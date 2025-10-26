/**
 * Sequential Group Controller - Frontend
 *
 * Auto-discovers workflow groups and creates dynamic range input widgets.
 * Based on patterns from rgthree's Fast Groups Muter.
 */

import { app } from "../../scripts/app.js";
import { ComfyWidgets } from "../../scripts/widgets.js";

// Helper to get all groups from the current workflow
function getWorkflowGroups() {
    if (!app.graph || !app.graph._groups) {
        return [];
    }

    return app.graph._groups
        .map((group, index) => ({
            id: group.id || index,
            title: group.title || `Group ${index + 1}`,
            color: group.color || "#888",
            bounding: group._bounding || [0, 0, 100, 100]
        }))
        .sort((a, b) => {
            // Sort by vertical position (top to bottom)
            return a.bounding[1] - b.bounding[1];
        });
}

// Create widgets for each discovered group
function refreshGroupWidgets(node) {
    const groups = getWorkflowGroups();

    // Get existing widget values (to preserve user input)
    const existingValues = {};
    if (node.widgets) {
        node.widgets.forEach(widget => {
            if (widget.group_id !== undefined) {
                existingValues[widget.group_id] = widget.value;
            }
        });
    }

    // Remove all group widgets (keep only the built-in ones)
    const builtInWidgetCount = 2; // reset_counter, manual_iteration
    if (node.widgets && node.widgets.length > builtInWidgetCount) {
        node.widgets = node.widgets.slice(0, builtInWidgetCount);
    }

    // Add widget for each group
    groups.forEach((group, index) => {
        const previousValue = existingValues[group.id] || "always";

        // Create text input widget
        const widget = node.addWidget(
            "text",
            `${group.title}`,
            previousValue,
            (value) => {
                // Widget value changed
                console.log(`Sequential Group Controller: ${group.title} = ${value}`);
            },
            {
                placeholder: "e.g., 1, 2+, 1-5, 3,5,7, always",
                group_id: group.id,
                serialize: true
            }
        );

        // Add custom styling hint
        widget._group_color = group.color;
    });

    // Update node size to fit all widgets
    node.setSize(node.computeSize());

    console.log(`Sequential Group Controller: Discovered ${groups.length} groups`);
}

// Main extension registration
app.registerExtension({
    name: "maneframe.SequentialGroupController",

    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name === "SequentialGroupController") {
            console.log("Sequential Group Controller: Registering node extension");

            // Override onNodeCreated
            const onNodeCreated = nodeType.prototype.onNodeCreated;
            nodeType.prototype.onNodeCreated = function () {
                const result = onNodeCreated?.apply(this, arguments);

                // Initial widget setup
                setTimeout(() => {
                    refreshGroupWidgets(this);
                }, 100);

                // Add refresh button via context menu
                const getExtraMenuOptions = this.getExtraMenuOptions;
                this.getExtraMenuOptions = function (canvas, options) {
                    getExtraMenuOptions?.apply(this, arguments);

                    options.push({
                        content: "🔄 Refresh Groups",
                        callback: () => {
                            refreshGroupWidgets(this);
                            app.graph.setDirtyCanvas(true);
                        }
                    });

                    options.push(null); // Separator

                    // Add preset options
                    options.push({
                        content: "Set All: Always",
                        callback: () => {
                            this.widgets.slice(2).forEach(w => {
                                w.value = "always";
                            });
                            app.graph.setDirtyCanvas(true);
                        }
                    });

                    options.push({
                        content: "Set All: Never",
                        callback: () => {
                            this.widgets.slice(2).forEach(w => {
                                w.value = "never";
                            });
                            app.graph.setDirtyCanvas(true);
                        }
                    });
                };

                return result;
            };

            // Refresh widgets when graph changes (groups added/removed/renamed)
            const onGraphChanged = nodeType.prototype.onGraphChanged;
            nodeType.prototype.onGraphChanged = function () {
                const result = onGraphChanged?.apply(this, arguments);

                // Debounce refresh
                if (this._refreshTimeout) {
                    clearTimeout(this._refreshTimeout);
                }

                this._refreshTimeout = setTimeout(() => {
                    refreshGroupWidgets(this);
                }, 500);

                return result;
            };

            // Custom drawing for visual feedback
            const onDrawForeground = nodeType.prototype.onDrawForeground;
            nodeType.prototype.onDrawForeground = function (ctx) {
                const result = onDrawForeground?.apply(this, arguments);

                // Draw iteration indicator
                if (this.outputs && this.outputs[0] && this.outputs[0].widget) {
                    const iteration = this.outputs[0].widget.value || 0;

                    ctx.save();
                    ctx.fillStyle = "#4a9eff";
                    ctx.font = "bold 14px sans-serif";
                    ctx.textAlign = "right";
                    ctx.fillText(`Iter: ${iteration}`, this.size[0] - 10, -5);
                    ctx.restore();
                }

                // Draw color indicators for group widgets
                if (this.widgets) {
                    this.widgets.slice(2).forEach((widget, index) => {
                        if (widget._group_color) {
                            const widgetY = widget.last_y || (30 + index * 30);

                            ctx.save();
                            ctx.fillStyle = widget._group_color;
                            ctx.fillRect(5, widgetY - 10, 4, 20);
                            ctx.restore();
                        }
                    });
                }

                return result;
            };

            // Handle loading from saved workflow
            const onConfigure = nodeType.prototype.onConfigure;
            nodeType.prototype.onConfigure = function (info) {
                const result = onConfigure?.apply(this, arguments);

                // Refresh widgets after configuration loads
                setTimeout(() => {
                    refreshGroupWidgets(this);
                }, 200);

                return result;
            };
        }
    },

    async setup() {
        console.log("Sequential Group Controller: Extension setup complete");
    }
});

console.log("Sequential Group Controller: Extension loaded");
