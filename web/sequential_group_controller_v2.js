/**
 * Sequential Group Controller v2.0 - Advanced Frontend
 *
 * Features:
 * - Visual toggle UI (Fast Groups Muter style)
 * - Automatic group muting via pre-execution hooks
 * - Real-time preview of active/muted groups
 * - Dual mode: Auto-Mute and Signal Only
 */

import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

// Constants
const ITERATION_KEY = "sgc_v2_iteration";
const NODE_TYPE = "SequentialGroupControllerV2";

// Utility: Get all groups from workflow
function getWorkflowGroups() {
    if (!app.graph || !app.graph._groups) {
        return [];
    }

    return app.graph._groups
        .map((group, index) => ({
            id: group.id || index,
            title: group.title || `Group ${index + 1}`,
            color: group.color || "#888",
            bounding: group._bounding || [0, 0, 100, 100],
            group: group  // Keep reference to original
        }))
        .sort((a, b) => a.bounding[1] - b.bounding[1]);  // Sort by Y position
}

// Utility: Get all nodes within a group
function getGroupNodes(group) {
    if (!app.graph) return [];

    const [x, y, w, h] = group._bounding || group.bounding;

    return app.graph._nodes.filter(node => {
        const nodeX = node.pos[0];
        const nodeY = node.pos[1];

        // Check if node's top-left corner is within group bounds
        return nodeX >= x && nodeX <= x + w && nodeY >= y && nodeY <= y + h;
    });
}

// Utility: Mute or unmute all nodes in a group
function setGroupMuted(group, mute) {
    const nodes = getGroupNodes(group);
    const mode = mute ? 2 : 0;  // 2 = LiteGraph.NEVER, 0 = LiteGraph.ALWAYS

    let count = 0;
    nodes.forEach(node => {
        if (node.mode !== mode) {
            node.mode = mode;
            count++;
        }
    });

    if (count > 0) {
        app.graph.setDirtyCanvas(true, true);
    }

    return count;
}

// Utility: Parse range string into specification
function parseRange(rangeStr) {
    if (!rangeStr) rangeStr = "";
    rangeStr = rangeStr.trim().toLowerCase();

    // Always
    if (rangeStr === "" || rangeStr === "always" || rangeStr === "*") {
        return { type: "always" };
    }

    // Never
    if (rangeStr === "never" || rangeStr === "none") {
        return { type: "never" };
    }

    // Once
    if (rangeStr === "once") {
        return { type: "set", values: new Set([1]) };
    }

    try {
        // From X onwards (e.g., "2+", "5+")
        if (rangeStr.includes("+")) {
            const start = parseInt(rangeStr.replace("+", "").trim()) || 1;
            return { type: "infinite_from", start };
        }

        // Range (e.g., "1-5", "10-20")
        if (rangeStr.includes("-") && !rangeStr.startsWith("-")) {
            const parts = rangeStr.split("-");
            if (parts.length === 2) {
                const start = parseInt(parts[0].trim());
                const end = parseInt(parts[1].trim());
                if (!isNaN(start) && !isNaN(end) && start <= end) {
                    const values = new Set();
                    for (let i = start; i <= end; i++) {
                        values.add(i);
                    }
                    return { type: "set", values };
                }
            }
        }

        // Comma-separated (e.g., "3,5,7", "1,2,3")
        if (rangeStr.includes(",")) {
            const values = new Set();
            rangeStr.split(",").forEach(part => {
                const num = parseInt(part.trim());
                if (!isNaN(num)) {
                    values.add(num);
                }
            });
            if (values.size > 0) {
                return { type: "set", values };
            }
        }

        // Single number
        const num = parseInt(rangeStr);
        if (!isNaN(num)) {
            return { type: "set", values: new Set([num]) };
        }
    } catch (e) {
        console.warn(`SGC v2: Failed to parse range "${rangeStr}":`, e);
    }

    // Default to always
    return { type: "always" };
}

// Utility: Check if iteration matches range
function matchesIteration(iteration, rangeSpec) {
    if (rangeSpec.type === "always") return true;
    if (rangeSpec.type === "never") return false;
    if (rangeSpec.type === "set") return rangeSpec.values.has(iteration);
    if (rangeSpec.type === "infinite_from") return iteration >= rangeSpec.start;
    return false;
}

// Utility: Get or increment iteration counter for a node
function getIteration(node, increment = false) {
    if (!node.properties) node.properties = {};

    const current = node.properties[ITERATION_KEY] || 0;

    if (increment) {
        node.properties[ITERATION_KEY] = current + 1;
        return current + 1;
    }

    return current;
}

function resetIteration(node) {
    if (!node.properties) node.properties = {};
    node.properties[ITERATION_KEY] = 0;
}

// Main pre-execution handler
function handlePreExecution() {
    console.log("SGC v2: Pre-execution hook fired");

    // Find all Sequential Group Controller v2 nodes
    const controllerNodes = app.graph._nodes.filter(
        node => node.type === NODE_TYPE
    );

    if (controllerNodes.length === 0) {
        console.log("SGC v2: No controller nodes found");
        return;
    }

    controllerNodes.forEach(node => {
        const mode = node.widgets?.[0]?.value || "Auto-Mute";

        if (mode !== "Auto-Mute") {
            console.log(`SGC v2: Node ${node.id} in Signal Only mode, skipping auto-mute`);
            return;
        }

        console.log(`SGC v2: Processing node ${node.id} in Auto-Mute mode`);

        // Increment iteration
        const nextIteration = getIteration(node, true);
        console.log(`SGC v2: Next iteration: ${nextIteration}`);

        // Get groups
        const groups = getWorkflowGroups();
        console.log(`SGC v2: Found ${groups.length} groups`);

        // Process each group
        const groupWidgets = node.widgets.slice(3);  // Skip mode, reset, manual

        groups.forEach((groupInfo, index) => {
            // Each group has 2 widgets: enabled toggle, range text
            const widgetIndex = index * 2;

            if (widgetIndex + 1 >= groupWidgets.length) {
                console.warn(`SGC v2: Widget index out of range for group ${groupInfo.title}`);
                return;
            }

            const enabledWidget = groupWidgets[widgetIndex];
            const rangeWidget = groupWidgets[widgetIndex + 1];

            const enabled = enabledWidget?.value ?? true;
            const rangeStr = rangeWidget?.value ?? "always";

            console.log(`SGC v2: Group "${groupInfo.title}": enabled=${enabled}, range="${rangeStr}"`);

            // Determine if should be active
            let shouldBeActive = false;

            if (enabled) {
                const rangeSpec = parseRange(rangeStr);
                shouldBeActive = matchesIteration(nextIteration, rangeSpec);
            }

            // Mute or unmute
            const shouldMute = !shouldBeActive;
            const numChanged = setGroupMuted(groupInfo.group, shouldMute);

            console.log(
                `SGC v2: Group "${groupInfo.title}": ` +
                `${shouldBeActive ? "ACTIVE" : "MUTED"} ` +
                `(${numChanged} nodes changed)`
            );
        });

        // Update node's iteration display
        node.setDirtyCanvas(true, true);
    });
}

// Register pre-execution hook
api.addEventListener("execution_start", () => {
    handlePreExecution();
});

// Custom widget: Group row with toggle + range input
function createGroupWidget(node, groupInfo, groupIndex) {
    // Create enabled toggle (boolean widget)
    const enabledWidget = node.addWidget(
        "toggle",
        `✓ ${groupInfo.title}`,
        true,
        () => {
            node.setDirtyCanvas(true);
        },
        {
            on: "yes",
            off: "no",
            serialize: true
        }
    );

    // Create range input (text widget)
    const rangeWidget = node.addWidget(
        "text",
        `  Range`,
        "always",
        () => {
            node.setDirtyCanvas(true);
        },
        {
            placeholder: "e.g., 1, 2+, 1-5, 3,5,7",
            serialize: true
        }
    );

    // Store group info on widgets
    enabledWidget._group_info = groupInfo;
    enabledWidget._group_index = groupIndex;
    rangeWidget._group_info = groupInfo;
    rangeWidget._group_index = groupIndex;

    return [enabledWidget, rangeWidget];
}

// Create or refresh all group widgets
function refreshGroupWidgets(node) {
    console.log("SGC v2: Refreshing group widgets");

    const groups = getWorkflowGroups();

    // Preserve existing values
    const existingValues = [];
    if (node.widgets) {
        // Skip first 3 widgets (mode, reset, manual)
        const groupWidgets = node.widgets.slice(3);

        for (let i = 0; i < groupWidgets.length; i += 2) {
            existingValues.push({
                enabled: groupWidgets[i]?.value ?? true,
                range: groupWidgets[i + 1]?.value ?? "always"
            });
        }
    }

    // Remove all group widgets (keep first 3)
    if (node.widgets && node.widgets.length > 3) {
        node.widgets = node.widgets.slice(0, 3);
    }

    // Add widgets for each group
    groups.forEach((groupInfo, index) => {
        const previousValues = existingValues[index] || {
            enabled: true,
            range: "always"
        };

        // Create toggle
        const enabledWidget = node.addWidget(
            "toggle",
            `✓ ${groupInfo.title}`,
            previousValues.enabled,
            () => node.setDirtyCanvas(true),
            { on: "yes", off: "no", serialize: true }
        );

        // Create range input
        const rangeWidget = node.addWidget(
            "text",
            `  └ Range`,
            previousValues.range,
            () => node.setDirtyCanvas(true),
            { placeholder: "1, 2+, 1-5, 3,5,7", serialize: true }
        );

        // Store metadata
        enabledWidget._group_info = groupInfo;
        enabledWidget._group_index = index;
        rangeWidget._group_info = groupInfo;
        rangeWidget._group_index = index;
    });

    // Update node size
    node.setSize(node.computeSize());

    console.log(`SGC v2: Added widgets for ${groups.length} groups`);
}

// Preview: Show which groups will be active on next queue
function previewNextIteration(node) {
    const mode = node.widgets?.[0]?.value || "Auto-Mute";

    if (mode !== "Auto-Mute") {
        return null;  // No preview in Signal Only mode
    }

    const currentIteration = getIteration(node);
    const nextIteration = currentIteration + 1;

    const groups = getWorkflowGroups();
    const groupWidgets = node.widgets.slice(3);

    const preview = {
        iteration: nextIteration,
        groups: []
    };

    groups.forEach((groupInfo, index) => {
        const widgetIndex = index * 2;

        if (widgetIndex + 1 >= groupWidgets.length) return;

        const enabled = groupWidgets[widgetIndex]?.value ?? true;
        const rangeStr = groupWidgets[widgetIndex + 1]?.value ?? "always";

        let willBeActive = false;

        if (enabled) {
            const rangeSpec = parseRange(rangeStr);
            willBeActive = matchesIteration(nextIteration, rangeSpec);
        }

        preview.groups.push({
            name: groupInfo.title,
            active: willBeActive,
            enabled: enabled,
            range: rangeStr
        });
    });

    return preview;
}

// Main extension registration
app.registerExtension({
    name: "maneframe.SequentialGroupController.v2",

    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name !== NODE_TYPE) return;

        console.log("SGC v2: Registering node extension");

        // Override onNodeCreated
        const onNodeCreated = nodeType.prototype.onNodeCreated;
        nodeType.prototype.onNodeCreated = function () {
            const result = onNodeCreated?.apply(this, arguments);

            // Initial widget setup (after a delay for graph to load)
            setTimeout(() => {
                refreshGroupWidgets(this);
            }, 100);

            // Add context menu options
            const getExtraMenuOptions = this.getExtraMenuOptions;
            this.getExtraMenuOptions = function (canvas, options) {
                getExtraMenuOptions?.apply(this, arguments);

                options.push(null);  // Separator

                options.push({
                    content: "🔄 Refresh Groups",
                    callback: () => {
                        refreshGroupWidgets(this);
                        app.graph.setDirtyCanvas(true);
                    }
                });

                options.push({
                    content: "🔁 Reset Iteration Counter",
                    callback: () => {
                        resetIteration(this);
                        app.graph.setDirtyCanvas(true);
                        alert("Iteration counter reset to 0");
                    }
                });

                options.push(null);  // Separator

                options.push({
                    content: "Set All: Always",
                    callback: () => {
                        const groupWidgets = this.widgets.slice(3);
                        for (let i = 1; i < groupWidgets.length; i += 2) {
                            groupWidgets[i].value = "always";
                        }
                        app.graph.setDirtyCanvas(true);
                    }
                });

                options.push({
                    content: "Set All: Never",
                    callback: () => {
                        const groupWidgets = this.widgets.slice(3);
                        for (let i = 1; i < groupWidgets.length; i += 2) {
                            groupWidgets[i].value = "never";
                        }
                        app.graph.setDirtyCanvas(true);
                    }
                });

                options.push({
                    content: "Enable All Groups",
                    callback: () => {
                        const groupWidgets = this.widgets.slice(3);
                        for (let i = 0; i < groupWidgets.length; i += 2) {
                            groupWidgets[i].value = true;
                        }
                        app.graph.setDirtyCanvas(true);
                    }
                });

                options.push({
                    content: "Disable All Groups",
                    callback: () => {
                        const groupWidgets = this.widgets.slice(3);
                        for (let i = 0; i < groupWidgets.length; i += 2) {
                            groupWidgets[i].value = false;
                        }
                        app.graph.setDirtyCanvas(true);
                    }
                });
            };

            return result;
        };

        // Custom drawing for visual feedback
        const onDrawForeground = nodeType.prototype.onDrawForeground;
        nodeType.prototype.onDrawForeground = function (ctx) {
            const result = onDrawForeground?.apply(this, arguments);

            // Draw iteration counter
            const currentIter = getIteration(this);
            const nextIter = currentIter + 1;

            ctx.save();
            ctx.fillStyle = "#4a9eff";
            ctx.font = "bold 16px sans-serif";
            ctx.textAlign = "right";
            ctx.fillText(`Iter: ${currentIter} → ${nextIter}`, this.size[0] - 10, -5);
            ctx.restore();

            // Draw preview status (if in Auto-Mute mode)
            const mode = this.widgets?.[0]?.value || "Auto-Mute";

            if (mode === "Auto-Mute") {
                const preview = previewNextIteration(this);

                if (preview) {
                    ctx.save();
                    ctx.font = "11px monospace";
                    ctx.textAlign = "left";

                    let yPos = this.size[1] + 20;

                    ctx.fillStyle = "#888";
                    ctx.fillText(`Next Queue (Iter ${preview.iteration}):`, 10, yPos);
                    yPos += 15;

                    preview.groups.forEach(group => {
                        const symbol = group.active ? "🟢" : "🔴";
                        const status = group.active ? "ACTIVE" : "MUTED";

                        ctx.fillStyle = group.active ? "#00ff88" : "#ff4444";
                        ctx.fillText(`${symbol} ${group.name}: ${status}`, 10, yPos);
                        yPos += 14;
                    });

                    ctx.restore();
                }
            }

            return result;
        };

        // Refresh on graph changes
        const onGraphChanged = nodeType.prototype.onGraphChanged;
        nodeType.prototype.onGraphChanged = function () {
            const result = onGraphChanged?.apply(this, arguments);

            if (this._refreshTimeout) {
                clearTimeout(this._refreshTimeout);
            }

            this._refreshTimeout = setTimeout(() => {
                refreshGroupWidgets(this);
            }, 500);

            return result;
        };

        // Handle loading from saved workflow
        const onConfigure = nodeType.prototype.onConfigure;
        nodeType.prototype.onConfigure = function (info) {
            const result = onConfigure?.apply(this, arguments);

            setTimeout(() => {
                refreshGroupWidgets(this);
            }, 200);

            return result;
        };
    },

    async setup() {
        console.log("SGC v2: Extension setup complete");
        console.log("SGC v2: Pre-execution hook registered");
    }
});

console.log("SGC v2: Extension loaded");
