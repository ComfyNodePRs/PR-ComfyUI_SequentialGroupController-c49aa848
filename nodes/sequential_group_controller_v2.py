"""Sequential Group Controller v2.0 - Visual toggle interface with automatic muting."""
import logging
from typing import Dict, Any, Tuple

logger = logging.getLogger(__name__)


class SequentialGroupControllerV2:
    """
    Visual group controller with automatic muting via pre-execution hooks.

    v2.0 Features:
    - Toggle-based UI (like Fast Groups Muter)
    - Automatic group muting before execution
    - Dual mode: Auto-Mute or Signal Output
    - Real-time visual feedback

    Most logic is client-side (JavaScript) for responsive UI and
    pre-execution hook integration. This Python node provides:
    - Minimal backend for Signal Output mode
    - State persistence
    - Registration point for frontend
    """

    # Persistent state (shared across all instances)
    _global_iteration_counter = 0

    CATEGORY = "SequentialGroupController"
    RETURN_TYPES = ("INT", "STRING", "STRING")
    RETURN_NAMES = ("iteration", "active_groups", "status")
    FUNCTION = "process"
    OUTPUT_NODE = False  # Not required to execute (client-side handles most logic)

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "mode": (["Auto-Mute", "Signal Only"], {
                    "default": "Auto-Mute",
                    "tooltip": "Auto-Mute: Automatically mutes groups | Signal Only: Outputs info for manual routing"
                }),
            },
            "optional": {
                "reset_counter": ("BOOLEAN", {
                    "default": True,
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
            }
        }

    @classmethod
    def IS_CHANGED(cls, **kwargs):
        """Force re-execution only in Signal Only mode."""
        if kwargs.get("mode") == "Signal Only":
            return float("nan")  # Always re-execute
        return False  # Don't re-execute in Auto-Mute (client-side handles it)

    def process(
        self,
        mode: str,
        reset_counter: bool = False,
        manual_iteration: int = -1,
        extra_pnginfo: Dict = None,
        unique_id: str = None
    ) -> Tuple[int, str, str]:
        """
        Minimal processing - most logic is client-side.

        In Auto-Mute mode:
        - JavaScript handles everything via pre-execution hooks
        - This just returns current state

        In Signal Only mode:
        - Returns iteration and group info for manual routing
        """

        # Handle counter reset
        if reset_counter:
            SequentialGroupControllerV2._global_iteration_counter = 0
            logger.info("SequentialGroupControllerV2: Counter reset to 0")

        # Determine current iteration
        if manual_iteration >= 0:
            current_iteration = manual_iteration
        else:
            # In Signal Only mode, increment here
            # In Auto-Mute mode, JavaScript increments
            if mode == "Signal Only":
                SequentialGroupControllerV2._global_iteration_counter += 1
            current_iteration = SequentialGroupControllerV2._global_iteration_counter

        # Get workflow info for Signal Only mode
        active_groups = ""
        status = f"Iteration {current_iteration}"

        if mode == "Signal Only" and extra_pnginfo:
            # Parse workflow and determine active groups
            # (This is duplicated from JS for fallback)
            workflow = extra_pnginfo.get("workflow", {})
            node_data = self._get_node_data(workflow, unique_id)

            if node_data:
                widget_values = node_data.get("widgets_values", [])
                groups = workflow.get("groups", [])

                active_list = []
                for idx, group in enumerate(groups):
                    # Widget indices: 0=mode, 1=reset, 2=manual, then groups start at 3
                    # Each group has: enabled_toggle, range_text
                    group_start_idx = 3 + (idx * 2)

                    if group_start_idx + 1 < len(widget_values):
                        enabled = widget_values[group_start_idx]  # boolean
                        range_str = widget_values[group_start_idx + 1]  # string

                        if enabled and self._matches_iteration(current_iteration, range_str):
                            active_list.append(group.get("title", f"Group {idx}"))

                active_groups = ", ".join(active_list) if active_list else "none"
                status = f"Iter {current_iteration} | Active: {active_groups}"

        logger.info(
            f"SequentialGroupControllerV2: Mode={mode}, "
            f"Iteration={current_iteration}, Active={active_groups}"
        )

        return (current_iteration, active_groups, status)

    def _matches_iteration(self, iteration: int, range_str: str) -> bool:
        """Quick range check (duplicated from JS for fallback)."""
        if not range_str or range_str.lower() in ["always", ""]:
            return True
        if range_str.lower() in ["never", "none"]:
            return False

        try:
            if "+" in range_str:
                start = int(range_str.replace("+", "").strip() or "1")
                return iteration >= start
            elif "-" in range_str and not range_str.startswith("-"):
                parts = range_str.split("-")
                start, end = int(parts[0]), int(parts[1])
                return start <= iteration <= end
            elif "," in range_str:
                values = [int(x.strip()) for x in range_str.split(",")]
                return iteration in values
            elif range_str.isdigit():
                return iteration == int(range_str)
        except (ValueError, IndexError):
            pass

        return True  # Default to always

    def _get_node_data(self, workflow: Dict, node_id: str) -> Dict:
        """Get this node's data from workflow."""
        if not node_id:
            return {}

        nodes = workflow.get("nodes", [])
        for node in nodes:
            if str(node.get("id")) == str(node_id):
                return node

        return {}


# Node registration
NODE_CLASS_MAPPINGS = {
    "SequentialGroupControllerV2": SequentialGroupControllerV2,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "SequentialGroupControllerV2": "🎛️ Sequential Group Controller v2",
}
