"""
Sequential Group Controller for ComfyUI
========================================

Control which groups execute based on iteration ranges.

Features:
- Auto-discovers all groups in workflow
- Range syntax: 1, 2+, 1-5, 3,5,7, always, never
- Internal iteration counter
- Dynamic UI that updates when groups change
"""

import os
import logging
import shutil
from pathlib import Path

logger = logging.getLogger(__name__)

# Import node classes
NODE_CLASS_MAPPINGS = {}
NODE_DISPLAY_NAME_MAPPINGS = {}

# Import v1.0
try:
    from .nodes.sequential_group_controller import (
        NODE_CLASS_MAPPINGS as V1_MAPPINGS,
        NODE_DISPLAY_NAME_MAPPINGS as V1_DISPLAY
    )
    NODE_CLASS_MAPPINGS.update(V1_MAPPINGS)
    NODE_DISPLAY_NAME_MAPPINGS.update(V1_DISPLAY)
    logger.info("Sequential Group Controller v1.0: Loaded")
except ImportError as e:
    logger.warning(f"Sequential Group Controller v1.0: Not available - {e}")

# Import v2.0
try:
    from .nodes.sequential_group_controller_v2 import (
        NODE_CLASS_MAPPINGS as V2_MAPPINGS,
        NODE_DISPLAY_NAME_MAPPINGS as V2_DISPLAY
    )
    NODE_CLASS_MAPPINGS.update(V2_MAPPINGS)
    NODE_DISPLAY_NAME_MAPPINGS.update(V2_DISPLAY)
    logger.info("Sequential Group Controller v2.0: Loaded")
except ImportError as e:
    logger.warning(f"Sequential Group Controller v2.0: Not available - {e}")

# Export for ComfyUI
__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS"]

# Web extensions directory setup
WEB_DIRECTORY = "./web"
NODE_CLASS_MAPPINGS = NODE_CLASS_MAPPINGS
NODE_DISPLAY_NAME_MAPPINGS = NODE_DISPLAY_NAME_MAPPINGS

logger.info(f"Sequential Group Controller: Loaded {len(NODE_CLASS_MAPPINGS)} node(s)")
for node_name, node_class in NODE_CLASS_MAPPINGS.items():
    display_name = NODE_DISPLAY_NAME_MAPPINGS.get(node_name, node_name)
    logger.info(f"  - {display_name} ({node_name})")
