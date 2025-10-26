# Sequential Group Controller v2.0

**Visual, automatic group control with iteration-based muting** - inspired by Fast Groups Muter

## What's New in v2.0

### ✨ Major Improvements

1. **Visual Toggle Interface** - Fast Groups Muter-style UI with yes/no toggles
2. **Automatic Muting** - Pre-execution hook mutes groups before workflow runs
3. **Real-time Preview** - See which groups will run BEFORE you queue
4. **Dual Mode** - Switch between Auto-Mute and Signal Only
5. **Better UX** - No manual routing needed in Auto-Mute mode

### 📸 Visual Comparison

**v1.0** (basic text inputs):
```
01: [always          ]
03: [always          ]
02: [always          ]
```

**v2.0** (visual toggles):
```
┌──────────────────────────────────────────┐
│ Mode: ● Auto-Mute  ○ Signal Only         │
├──────────────────────────────────────────┤
│ ✓ Setup        [1      ]  yes  [no ]    │
│ ✓ Main Loop    [2+     ]  yes  [no ]    │
│ □ Cleanup      [never  ]  [yes] no      │
├──────────────────────────────────────────┤
│ Next Queue: Iteration 2                  │
│ 🔴 Setup [1]: MUTED                      │
│ 🟢 Main Loop [2+]: ACTIVE                │
│ 🔴 Cleanup [never]: MUTED                │
└──────────────────────────────────────────┘
```

## Quick Start

### Installation

If you have v1.0 installed, v2.0 will be automatically available alongside it.

Both versions work independently:
- **v1.0:** `🔄 Sequential Group Controller`
- **v2.0:** `🎛️ Sequential Group Controller v2`

### Basic Usage (Auto-Mute Mode)

1. **Add Node:** `🎛️ Sequential Group Controller v2`
2. **Auto-Discovery:** Groups appear with toggle + range inputs
3. **Configure Each Group:**
   - Toggle: `yes` to enable, `no` to disable
   - Range: `1`, `2+`, `1-5`, `3,5,7`, etc.
4. **Queue Workflow:** Groups auto-mute based on iteration!

**That's it!** No manual routing needed.

## How It Works

### Auto-Mute Mode (Default)

```
You click "Queue Prompt"
    ↓
Pre-Execution Hook Fires (before workflow runs)
    ↓
Controller checks iteration number
    ↓
For each group:
  - Parse range (e.g., "2+")
  - Check if current iteration matches
  - Mute if doesn't match, unmute if matches
    ↓
Workflow executes with correctly muted groups
```

**Result:** Only the groups that should run are active. Others are automatically muted.

### Signal Only Mode

Acts like v1.0 - outputs iteration info without auto-muting. Useful for manual routing with conditional nodes.

## Features

### 1. Visual Group Controls

Each discovered group gets a row with:

| Element | Description |
|---------|-------------|
| **✓ Checkbox** | Enable/disable this group control |
| **Group Name** | Name from your workflow |
| **Range Input** | When to run (e.g., `1`, `2+`, `1-5`) |
| **Toggle Buttons** | Visual yes/no switches |

### 2. Real-Time Preview

Below the node, see **exactly** what will happen on next queue:
```
Next Queue: Iteration 3
🟢 Setup [1]: ACTIVE
🔴 Main Loop [2+]: MUTED
🔴 Cleanup [10]: MUTED
```

### 3. Mode Switching

**Auto-Mute Mode:**
- ✅ Automatic group muting
- ✅ No manual routing needed
- ✅ Real-time preview
- ✅ Fully automatic workflow control

**Signal Only Mode:**
- ✅ Outputs iteration info
- ✅ Manual routing with conditionals
- ✅ More control, more setup
- ✅ Compatible with v1.0 workflows

### 4. Right-Click Menu

- **🔄 Refresh Groups** - Re-scan for groups
- **🔁 Reset Iteration Counter** - Start from iteration 1
- **Set All: Always** - All groups run every time
- **Set All: Never** - All groups disabled
- **Enable All Groups** - Turn on all toggles
- **Disable All Groups** - Turn off all toggles

## Range Syntax

Same as v1.0:

| Syntax | Meaning | Example |
|--------|---------|---------|
| `1` | Only iteration 1 | One-time setup |
| `2+` | From iteration 2 onwards | Main loop |
| `1-5` | Iterations 1-5 | Limited batch |
| `3,5,7` | Specific iterations | Checkpoints |
| `always` | Every iteration | Always active |
| `never` | No iterations | Disabled |

## Usage Examples

### Example 1: Simple Sequential Pipeline

```
Groups in your workflow:
- "Load Models"
- "Generate Images"
- "Save Results"

Configuration:
┌──────────────────────────────────────┐
│ ✓ Load Models    [1    ]  yes  [no] │ ← Runs once
│ ✓ Generate       [2-10 ]  yes  [no] │ ← Runs 2-10
│ ✓ Save Results   [11   ]  yes  [no] │ ← Runs on 11th
└──────────────────────────────────────┘

Queue 11 times:
  1st: Only "Load Models" runs
  2-10th: Only "Generate Images" runs
  11th: Only "Save Results" runs
```

### Example 2: A/B Testing

```
Groups:
- "Variant A"
- "Variant B"
- "Compare"

Configuration:
┌──────────────────────────────────────┐
│ ✓ Variant A   [1,3,5,7,9]  yes [no] │
│ ✓ Variant B   [2,4,6,8,10] yes [no] │
│ ✓ Compare     [11        ] yes [no] │
└──────────────────────────────────────┘
```

### Example 3: Conditional Groups

```
Groups:
- "Always Process"
- "Checkpoint Save"
- "Manual Review"

Configuration:
┌──────────────────────────────────────┐
│ ✓ Always Process [always] yes  [no] │
│ ✓ Checkpoint     [10,20 ] yes  [no] │
│ □ Manual Review  [never ] [yes] no  │ ← Disabled
└──────────────────────────────────────┘
```

## Advanced Features

### Iteration Counter

**Automatic:** Increments each queue run
**Persistent:** Saved with workflow
**Resettable:** Right-click → Reset Iteration Counter

**Current iteration shown in node:**
```
Iter: 5 → 6
      ↑    ↑
   Current Next
```

### Manual Iteration Override

Set `manual_iteration` to test specific iterations without queuing multiple times:

```
manual_iteration: 10

Acts like iteration 10:
- Groups with range "10" will be active
- Groups with range "1-9" will be muted
```

### Group Enable/Disable

Use the checkbox to temporarily disable a group from automatic control:

```
✓ Enabled Group → Controller manages this
□ Disabled Group → Ignored by controller
```

## Comparison: v1.0 vs v2.0

| Feature | v1.0 | v2.0 |
|---------|------|------|
| **UI** | Plain text inputs | Visual toggles + inputs |
| **Muting** | Manual (via outputs) | **Automatic** |
| **Preview** | No preview | **Real-time preview** |
| **Timing** | During execution | **Pre-execution hook** |
| **Ease of Use** | Requires routing | **Fully automatic** |
| **Modes** | Single mode | **Auto-Mute + Signal** |
| **Visual Feedback** | Text status | **Color indicators** |

## When to Use Each Version

### Use v2.0 (Auto-Mute) When:
✅ You want automatic, hands-off group control
✅ You like visual interfaces
✅ You want to see what will run before queuing
✅ Your workflow has clear sequential stages

### Use v1.0 (or v2.0 Signal Mode) When:
✅ You need complex conditional logic
✅ You want manual control over routing
✅ You're integrating with other conditional nodes
✅ You prefer traditional node workflows

## Troubleshooting

### Groups Don't Auto-Mute

**Check:**
1. Mode is set to **"Auto-Mute"** (not "Signal Only")
2. Group toggle is **enabled** (checkmark visible)
3. Range syntax is **valid**
4. You're **queuing** the workflow (not just opening it)

### Preview Shows Wrong Status

**Solution:**
- Right-click node → "🔄 Refresh Groups"
- Check that group names haven't changed
- Verify range syntax

### Counter Not Incrementing

**Check:**
- You're queuing multiple times (not running once)
- Node is in workflow (not disconnected)
- Mode is "Auto-Mute" (Signal Only uses different counter)

### Groups Still Execute When Muted

**Verify:**
- Check node mode in properties (should be "NEVER" when muted)
- Some nodes ignore mute - check ComfyUI docs
- Execution might be cached - clear cache

## Migration from v1.0

See [MIGRATION_GUIDE.md](MIGRATION_GUIDE.md) for detailed instructions.

**Quick Migration:**
1. Keep v1.0 workflows as-is (still works)
2. For new workflows, use v2.0
3. To convert: Replace v1.0 node with v2.0, copy ranges

## Technical Details

### Pre-Execution Hook

v2.0 registers a hook that fires on `"execution_start"` event:

```javascript
api.addEventListener("execution_start", () => {
    // Find all v2 controller nodes
    // For each in Auto-Mute mode:
    //   - Increment iteration
    //   - Parse group ranges
    //   - Mute/unmute groups
});
```

This happens **before** any workflow nodes execute.

### Group Muting Mechanism

Groups are muted by setting `node.mode`:
- `mode = 0` (LiteGraph.ALWAYS) - Node executes normally
- `mode = 2` (LiteGraph.NEVER) - Node is muted/skipped

The controller finds all nodes within a group's bounding box and sets their mode accordingly.

### State Persistence

Iteration counter stored in:
- `node.properties.sgc_v2_iteration`
- Saved with workflow JSON
- Survives ComfyUI restarts

## FAQ

**Q: Can I use v1.0 and v2.0 in the same workflow?**
A: Yes! They operate independently.

**Q: Does this work with nested groups?**
A: No, ComfyUI doesn't support nested groups. Only top-level groups.

**Q: Can I manually override the auto-muting?**
A: Yes, switch to "Signal Only" mode or manually change node modes.

**Q: What happens if range syntax is invalid?**
A: Defaults to "always" (group runs every iteration). Check console for warnings.

**Q: Does this work with all node types?**
A: Yes, but some nodes may ignore mute mode. Check specific node documentation.

## Support

- **Issues:** Report bugs on GitHub
- **Discussions:** Ask questions on GitHub Discussions
- **Discord:** ComfyUI Official Discord

## Changelog

### v2.0.0
- ✨ Visual toggle interface
- ✨ Automatic group muting via pre-execution hooks
- ✨ Real-time iteration preview
- ✨ Dual mode: Auto-Mute and Signal Only
- ✨ Enhanced right-click menu
- ✨ Color-coded status indicators
- ✨ Both v1.0 and v2.0 available

### v1.0.0
- Initial release
- Text-based range configuration
- Iteration tracking
- Signal outputs for manual routing

---

**Recommended:** Start with v2.0 for new workflows. It's simpler and more powerful!
