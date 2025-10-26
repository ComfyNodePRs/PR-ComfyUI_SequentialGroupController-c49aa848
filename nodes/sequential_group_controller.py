"""Sequential Group Controller for ComfyUI - Control group execution by iteration ranges."""
import logging
from typing import Dict, Any, Tuple, Set, Optional

logger = logging.getLogger(__name__)


class SequentialGroupController:
    """
    Controls group execution based on iteration ranges.

    Automatically discovers all groups in the workflow and provides
    range configuration for each. Supports syntax like:
    - "1" = run only on iteration 1
    - "2+" = run from iteration 2 onwards
    - "1-5" = run on iterations 1 through 5
    - "3,5,7" = run only on iterations 3, 5, and 7
    - "always" or empty = always run
    - "never" = never run
    """

    # Class variable to persist iteration counter across runs
    _iteration_counter = 0
    _last_workflow_id = None

    CATEGORY = "SequentialGroupController"
    RETURN_TYPES = ("INT", "STRING", "STRING")
    RETURN_NAMES = ("iteration", "status", "active_groups")
    FUNCTION = "control_groups"
    OUTPUT_NODE = True  # Ensures this node executes

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {},
            "optional": {
                "reset_counter": ("BOOLEAN", {
                    "default": False,
                    "tooltip": "Reset iteration counter to 0"
                }),
                "manual_iteration": ("INT", {
                    "default": -1,
                    "min": -1,
                    "max": 1000,
                    "tooltip": "Override iteration (-1 to use auto counter)"
                }),
            },
            "hidden": {
                "extra_pnginfo": "EXTRA_PNGINFO",
                "unique_id": "UNIQUE_ID",
                "prompt": "PROMPT",
            }
        }

    @classmethod
    def IS_CHANGED(cls, **kwargs):
        """Force re-execution each time."""
        return float("nan")

    def parse_range(self, range_str: str) -> Dict[str, Any]:
        """
        Parse range string into iteration specification.

        Args:
            range_str: Range specification string

        Returns:
            Dict with "type" and related fields:
            - {"type": "always"} - run every iteration
            - {"type": "never"} - never run
            - {"type": "set", "values": {1, 2, 3}} - specific iterations
            - {"type": "infinite_from", "start": 2} - from iteration X onwards
        """
        if not range_str:
            range_str = ""

        range_str = range_str.strip().lower()

        # Always run
        if range_str in ["always", "", "*", "all"]:
            return {"type": "always"}

        # Never run
        if range_str in ["never", "none", "skip"]:
            return {"type": "never"}

        # Once (iteration 1)
        if range_str == "once":
            return {"type": "set", "values": {1}}

        try:
            # Infinite from X (e.g., "2+", "5+")
            if "+" in range_str:
                start_str = range_str.replace("+", "").strip()
                start = int(start_str) if start_str else 1
                return {"type": "infinite_from", "start": start}

            # Range (e.g., "1-5", "10-20")
            if "-" in range_str and not range_str.startswith("-"):
                parts = range_str.split("-")
                if len(parts) == 2:
                    start, end = int(parts[0].strip()), int(parts[1].strip())
                    if start <= end:
                        return {"type": "set", "values": set(range(start, end + 1))}

            # Comma-separated (e.g., "3,5,7", "1,2,3")
            if "," in range_str:
                values = set()
                for part in range_str.split(","):
                    part = part.strip()
                    if part.isdigit():
                        values.add(int(part))
                if values:
                    return {"type": "set", "values": values}

            # Single number
            if range_str.isdigit():
                return {"type": "set", "values": {int(range_str)}}

        except (ValueError, IndexError) as e:
            logger.warning(f"SequentialGroupController: Invalid range '{range_str}': {e}")

        # Default to always if parsing fails
        logger.warning(f"SequentialGroupController: Could not parse range '{range_str}', defaulting to 'always'")
        return {"type": "always"}

    def should_run(self, iteration: int, range_spec: Dict[str, Any]) -> bool:
        """
        Check if iteration matches range specification.

        Args:
            iteration: Current iteration number
            range_spec: Parsed range specification from parse_range()

        Returns:
            True if the group should run on this iteration
        """
        spec_type = range_spec.get("type", "always")

        if spec_type == "always":
            return True
        elif spec_type == "never":
            return False
        elif spec_type == "set":
            return iteration in range_spec.get("values", set())
        elif spec_type == "infinite_from":
            return iteration >= range_spec.get("start", 1)

        return False

    def format_range_spec(self, range_spec: Dict[str, Any]) -> str:
        """Format range spec for display."""
        spec_type = range_spec.get("type", "always")

        if spec_type == "always":
            return "always"
        elif spec_type == "never":
            return "never"
        elif spec_type == "set":
            values = sorted(range_spec.get("values", []))
            if len(values) <= 5:
                return ",".join(map(str, values))
            else:
                return f"{','.join(map(str, values[:3]))}...({len(values)} total)"
        elif spec_type == "infinite_from":
            start = range_spec.get("start", 1)
            return f"{start}+"

        return "unknown"

    def control_groups(
        self,
        reset_counter: bool = False,
        manual_iteration: int = -1,
        extra_pnginfo: Optional[Dict] = None,
        unique_id: Optional[str] = None,
        prompt: Optional[Dict] = None
    ) -> Tuple[int, str, str]:
        """
        Main function to control group execution based on iteration.

        Args:
            reset_counter: If True, reset iteration counter to 0
            manual_iteration: Manual iteration override (-1 for auto)
            extra_pnginfo: Workflow metadata
            unique_id: This node's unique ID
            prompt: Full prompt structure

        Returns:
            Tuple of (iteration_number, status_message, active_groups_csv)
        """
        # Determine current workflow ID (for tracking)
        workflow_id = None
        if extra_pnginfo:
            workflow = extra_pnginfo.get("workflow", {})
            workflow_id = workflow.get("id", None)

        # Reset counter if requested or if workflow changed
        if reset_counter or (workflow_id and workflow_id != self._last_workflow_id):
            SequentialGroupController._iteration_counter = 0
            SequentialGroupController._last_workflow_id = workflow_id
            logger.info("SequentialGroupController: Counter reset")

        # Increment counter
        SequentialGroupController._iteration_counter += 1

        # Determine current iteration
        if manual_iteration >= 0:
            current_iteration = manual_iteration
            logger.info(f"SequentialGroupController: Using manual iteration: {current_iteration}")
        else:
            current_iteration = SequentialGroupController._iteration_counter

        logger.info(f"SequentialGroupController: Iteration {current_iteration}")

        # Get groups from workflow
        if not extra_pnginfo:
            logger.warning("SequentialGroupController: No workflow info available")
            return (current_iteration, "No workflow info", "")

        workflow = extra_pnginfo.get("workflow", {})
        groups = workflow.get("groups", [])

        if not groups:
            logger.info("SequentialGroupController: No groups found in workflow")
            return (current_iteration, f"Iteration {current_iteration} | No groups found", "")

        # Get this node's widget values (group range configurations)
        # Widget values are stored in the workflow data
        node_data = self._get_node_data(workflow, unique_id)
        widget_values = node_data.get("widgets_values", []) if node_data else []

        # Process each group
        status_parts = []
        active_groups = []

        for idx, group in enumerate(groups):
            group_title = group.get("title", f"Group {idx + 1}")

            # Get range configuration for this group from widgets
            # Skip first 2 widgets (reset_counter, manual_iteration)
            widget_idx = idx + 2
            range_str = widget_values[widget_idx] if widget_idx < len(widget_values) else "always"

            # Parse range and determine if should run
            range_spec = self.parse_range(range_str)
            should_run = self.should_run(current_iteration, range_spec)

            # Format status
            range_display = self.format_range_spec(range_spec)
            status_symbol = "✓" if should_run else "✗"
            status_parts.append(f"{group_title}[{range_display}]:{status_symbol}")

            if should_run:
                active_groups.append(group_title)

            logger.info(
                f"SequentialGroupController: Group '{group_title}' "
                f"range={range_display} active={should_run}"
            )

        status = f"Iter {current_iteration} | " + " ".join(status_parts)
        active_groups_str = ", ".join(active_groups) if active_groups else "none"

        logger.info(f"SequentialGroupController: Active groups: {active_groups_str}")

        return (current_iteration, status, active_groups_str)

    def _get_node_data(self, workflow: Dict, node_id: Optional[str]) -> Optional[Dict]:
        """Get this node's data from workflow."""
        if not node_id:
            return None

        nodes = workflow.get("nodes", [])
        for node in nodes:
            if str(node.get("id")) == str(node_id):
                return node

        return None


# Node registration
NODE_CLASS_MAPPINGS = {
    "SequentialGroupController": SequentialGroupController,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "SequentialGroupController": "🔄 Sequential Group Controller",
}
