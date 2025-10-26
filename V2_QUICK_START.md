# Sequential Group Controller v2.0 - Quick Start Guide

## 🎯 What This Does

**Control which groups run on each iteration - fully automatically!**

Inspired by Fast Groups Muter, but with iteration logic instead of manual toggles.

## 🚀 5-Minute Setup

### Step 1: Add the Node (30 seconds)

1. **Add Node** → Search for "Sequential"
2. Select **"🎛️ Sequential Group Controller v2"**
3. Node appears in your workflow

### Step 2: Groups Auto-Discover (Instant!)

The node **automatically finds all groups** in your workflow.

You'll see them listed with:
- ✓ Checkbox to enable/disable
- Group name
- Range text input
- Yes/No toggle buttons

```
┌──────────────────────────────────────┐
│ Mode: [Auto-Mute▼]                   │
├──────────────────────────────────────┤
│ ✓ Setup        [____]  yes  [no]    │ ← Your groups!
│ ✓ Main Loop    [____]  yes  [no]    │
│ ✓ Cleanup      [____]  yes  [no]    │
└──────────────────────────────────────┘
```

### Step 3: Configure Ranges (2 minutes)

Click in the range field and type when each group should run:

**Common Patterns:**

| Type | Meaning | Use For |
|------|---------|---------|
| `1` | Once (iteration 1) | Initial setup |
| `2+` | From 2 onwards | Main processing |
| `1-10` | Iterations 1-10 | Limited batch |
| `10,20,30` | Specific runs | Checkpoints |
| `always` | Every time | Always-active |
| `never` | Disabled | Skip |

**Example Setup:**
```
Setup:    1        ← Runs once at start
Main:     2+       ← Runs from 2nd onwards
Cleanup:  never    ← Disabled
```

### Step 4: Queue Multiple Times (It Just Works!)

Press **"Queue Prompt"** multiple times.

**What Happens:**

**Queue #1:**
```
Preview shows:
🟢 Setup: ACTIVE      ← Will run
🔴 Main: MUTED        ← Won't run
🔴 Cleanup: MUTED     ← Won't run

Result: Only Setup executes
```

**Queue #2:**
```
Preview shows:
🔴 Setup: MUTED       ← Won't run
🟢 Main: ACTIVE       ← Will run
🔴 Cleanup: MUTED     ← Won't run

Result: Only Main executes
```

**Queue #3, #4, #5... →** Same as #2 (Main keeps running)

---

## 💡 Key Features

### 1. **Automatic Muting**
- No manual routing needed!
- Groups auto-mute before execution
- Based on current iteration + your ranges

### 2. **Real-Time Preview**
- See what WILL run before you queue
- Color-coded: 🟢 Active | 🔴 Muted
- Shown below the node

### 3. **Visual Toggle Interface**
- Enable/disable groups with checkboxes
- Yes/No toggle buttons (like Fast Groups Muter)
- Clean, visual interface

### 4. **Dual Mode**
- **Auto-Mute** (default): Automatic group control
- **Signal Only**: Outputs info for manual routing (like v1.0)

---

## 🎮 Example Workflows

### Example 1: Sequential Pipeline

```
Groups:
- "Load Models"    → Range: 1       (once at start)
- "Generate"       → Range: 2-100   (main processing)
- "Save All"       → Range: 101     (after 100 iterations)

Queue 101 times:
  Run 1: Load models
  Run 2-100: Generate images (99 iterations)
  Run 101: Save all results
```

### Example 2: A/B Testing

```
Groups:
- "Test A"    → Range: 1,3,5,7,9     (odd iterations)
- "Test B"    → Range: 2,4,6,8,10    (even iterations)
- "Compare"   → Range: 11            (after both complete)

Queue 11 times:
  Runs 1,3,5,7,9: Test A
  Runs 2,4,6,8,10: Test B
  Run 11: Compare results
```

### Example 3: Periodic Checkpoints

```
Groups:
- "Processing"   → Range: always       (every iteration)
- "Checkpoint"   → Range: 10,20,30     (every 10 iterations)

Queue 30 times:
  All runs: Processing executes
  Runs 10,20,30: Processing + Checkpoint
```

---

## 🔧 Right-Click Menu

Right-click the node for quick actions:

- **🔄 Refresh Groups** - Re-scan for groups
- **🔁 Reset Iteration Counter** - Start from iteration 1
- **Set All: Always** - All groups run every time
- **Set All: Never** - Disable all groups
- **Enable/Disable All Groups** - Toggle all checkboxes

---

## ❓ Common Questions

### How do I reset the counter?

Right-click node → **"🔁 Reset Iteration Counter"**

Or set the `reset_counter` checkbox to `True` and queue once.

### Groups don't appear?

Right-click node → **"🔄 Refresh Groups"**

Make sure you've created groups in your workflow:
- Select nodes → Right-click → "Add to Group"

### How do I test iteration 10 without queuing 10 times?

Set `manual_iteration` to `10`.

The node will act like it's iteration 10, so you can see which groups would be active.

### Can I disable a group temporarily?

Yes! Uncheck the ✓ checkbox next to the group name.

The controller will ignore that group.

### What if I want manual control (no auto-muting)?

Change **Mode** from "Auto-Mute" to **"Signal Only"**.

Now it works like v1.0 - outputs iteration info without auto-muting.

---

## 🎨 Visual Guide

### The Node Interface

```
┌─────────────────────────────────────────────┐
│ 🎛️ Sequential Group Controller v2          │ ← Node title
├─────────────────────────────────────────────┤
│ mode: [Auto-Mute ▼]                         │ ← Mode switcher
│ reset_counter: [ ] False                    │ ← Reset option
│ manual_iteration: -1                        │ ← Test override
│                                             │
│ ✓ Setup        [1      ]  yes  [no]        │ ← Group 1
│ ✓ Main Loop    [2+     ]  yes  [no]        │ ← Group 2
│ ✓ Cleanup      [10     ]  yes  [no]        │ ← Group 3
├─────────────────────────────────────────────┤
│ Outputs:                                    │
│  iteration:     3                           │ ← Current iteration
│  active_groups: "Main Loop"                 │ ← Which are active
│  status:        "Iter 3 | Active: Main..."  │ ← Status message
└─────────────────────────────────────────────┘
```

### Preview Below Node

```
Iter: 3 → 4                    ← Top right: Current → Next

Next Queue (Iter 4):           ← Below node:
🟢 Setup [1]: ACTIVE             Preview of next
🔴 Main Loop [2+]: MUTED         queue run
🔴 Cleanup [10]: MUTED
```

---

## 🆚 v2.0 vs v1.0

**Use v2.0 when:**
- ✅ You want automatic group control
- ✅ You like visual interfaces
- ✅ You want to see preview before queuing
- ✅ You want hands-off automation

**Use v1.0 when:**
- ✅ You need manual control
- ✅ You're integrating with complex conditionals
- ✅ You prefer traditional text-only nodes

Both versions available! Try v2.0 first - it's easier.

---

## 🚦 Range Syntax Cheat Sheet

```
ONCE:
  1, 5, 10                  → Specific iterations

RANGE:
  1-5, 10-20                → Iterations 1-5, 10-20

ONGOING:
  2+, 10+                   → From iteration N onwards

MULTIPLE:
  1,5,10, 2,4,6             → List of iterations

KEYWORDS:
  always, never, once       → Special values
```

---

## ✅ Quick Checklist

Setup:
- [ ] Created groups in workflow
- [ ] Added Sequential Group Controller v2 node
- [ ] Groups auto-discovered (check they appear)
- [ ] Configured ranges for each group
- [ ] Mode set to "Auto-Mute"

Test:
- [ ] Queued workflow first time
- [ ] Checked which groups ran
- [ ] Queued again to test iteration 2
- [ ] Verified preview matches actual execution

---

## 🎓 Next Steps

1. **Try the demos:** Load `workflows/DEMO_WORKFLOW.json` or `workflows/ONE_THEN_LOOP_WORKFLOW.json`
2. **Read full docs:** [README_V2.md](README_V2.md)
3. **Learn advanced features:** Mode switching, manual iteration, etc.
4. **Check examples:** Real-world use cases in docs

---

**That's it! You're ready to use Sequential Group Controller v2.** 🎉

The key difference from Fast Groups Muter: Instead of manually toggling groups on/off, you set **ranges** that automatically control when groups run based on **iteration number**.

Simple, powerful, automatic! 🚀
