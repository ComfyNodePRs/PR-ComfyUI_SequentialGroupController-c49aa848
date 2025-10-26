# How Sequential Group Controller Works

## Quick Visual Guide

### The Problem It Solves

**Before:** Complex conditional logic to control execution order
```
┌────────────┐    ┌──────────────┐    ┌─────────────┐
│ easy int   │───►│ easy compare │───►│ easy ifElse │───► Route to groups
└────────────┘    └──────────────┘    └─────────────┘
     ↓
┌────────────┐
│ easy seed  │
└────────────┘
```

**After:** Simple range configuration
```
┌──────────────────────────────┐
│ Sequential Group Controller  │
│                              │
│ First Group:    [1      ]    │ ← Type "1" (run once)
│ Second Group:   [2+     ]    │ ← Type "2+" (run from 2nd onwards)
│ Cleanup:        [10     ]    │ ← Type "10" (run only on 10th)
└──────────────────────────────┘
```

---

## Step-by-Step Tutorial

### Step 1: Create Groups in Your Workflow

1. **Select nodes** you want in a group
2. **Right-click** → "Add to Group" → "New Group"
3. **Name the group** (e.g., "Setup", "Main Loop", "Cleanup")

Example:
```
┌─────────────────────────────┐
│ Group: "Setup"              │
│                             │
│  ┌──────────┐               │
│  │ Load     │               │
│  │ Model    │               │
│  └──────────┘               │
│                             │
│  ┌──────────┐               │
│  │ Init     │               │
│  │ Settings │               │
│  └──────────┘               │
└─────────────────────────────┘
```

### Step 2: Add Sequential Group Controller Node

1. **Add Node** → `SequentialGroupController` → `Sequential Group Controller`
2. The node will **automatically discover** all groups in your workflow
3. You'll see a **text field for each group**

### Step 3: Configure Range for Each Group

The node shows one text field per group. Type the range syntax for when that group should run:

```
┌───────────────────────────────────────┐
│  🔄 Sequential Group Controller       │
├───────────────────────────────────────┤
│                                       │
│  reset_counter:  [ ] False            │
│  manual_iteration: -1                 │
│                                       │
│  Setup:          [1             ]  ◄─── Type "1" here
│  Main Loop:      [2+            ]  ◄─── Type "2+" here
│  Cleanup:        [never         ]  ◄─── Type "never" here
│                                       │
├───────────────────────────────────────┤
│ Outputs:                              │
│  iteration      → 1                   │
│  status         → "Iter 1 | Setup[1]:✓...│
│  active_groups  → "Setup"             │
└───────────────────────────────────────┘
```

### Step 4: Queue the Workflow Multiple Times

**First Run (Iteration 1):**
```
Status: "Iter 1 | Setup[1]:✓ Main Loop[2+]:✗ Cleanup[never]:✗"
Active: "Setup"
```
Only the "Setup" group is active ✓

**Second Run (Iteration 2):**
```
Status: "Iter 2 | Setup[1]:✗ Main Loop[2+]:✓ Cleanup[never]:✗"
Active: "Main Loop"
```
Now only "Main Loop" is active ✓

**Third Run (Iteration 3):**
```
Status: "Iter 3 | Setup[1]:✗ Main Loop[2+]:✓ Cleanup[never]:✗"
Active: "Main Loop"
```
"Main Loop" continues running ✓

**And so on...**

---

## Understanding the Outputs

### Output 1: `iteration` (INT)
- Current iteration number
- Starts at 1, increments each queue
- Use this to see which run you're on

### Output 2: `status` (STRING)
- Summary of all groups and their states
- Format: `"Iter N | GroupName[range]:✓/✗ ..."`
- ✓ = Active, ✗ = Inactive

### Output 3: `active_groups` (STRING)
- Comma-separated list of active group names
- Example: `"Setup, Main Loop"`
- Use this to route execution or display info

---

## Range Syntax Cheat Sheet

| What You Type | What It Means | Example Use |
|--------------|---------------|-------------|
| `1` | Only iteration 1 | One-time setup |
| `5` | Only iteration 5 | Specific checkpoint |
| `2+` | From iteration 2 onwards | Main processing loop |
| `5+` | From iteration 5 onwards | After warmup |
| `1-5` | Iterations 1 through 5 | Limited batch |
| `1-10` | Iterations 1 through 10 | First 10 runs |
| `2,4,6` | Only iterations 2, 4, 6 | Even iterations |
| `1,5,10` | Only iterations 1, 5, 10 | Checkpoints |
| `always` or empty | Every iteration | Always-active |
| `never` | No iterations | Temporarily disabled |

---

## Common Patterns

### Pattern 1: Setup → Process → Cleanup
```
Setup:    "1"       (run once at start)
Process:  "2-99"    (run iterations 2-99)
Cleanup:  "100"     (run on 100th iteration)
```

### Pattern 2: A/B Testing
```
Variant A: "1,3,5,7,9"    (odd iterations)
Variant B: "2,4,6,8,10"   (even iterations)
Compare:   "11"           (after both complete)
```

### Pattern 3: Progressive Quality
```
Draft:    "1-5"     (quick drafts first)
Medium:   "6-10"    (medium quality next)
High:     "11+"     (high quality after)
```

### Pattern 4: Periodic Checkpoints
```
Processing:  "always"        (runs every time)
Checkpoint:  "10,20,30,40"   (save every 10)
```

---

## Troubleshooting

### ❓ "My groups don't show up"

**Solution:** Right-click the node → `🔄 Refresh Groups`

The node auto-discovers groups when:
- You first add the node
- You load a workflow
- Groups are created/renamed

But you can manually refresh anytime.

---

### ❓ "Counter stays at 1"

**Check:** Are you **queuing multiple times**?

The counter only increments when you **queue the workflow** multiple times, not when you run it once.

```
✓ Correct:
   Queue Prompt → Run completes
   Queue Prompt → Run completes (counter = 2)
   Queue Prompt → Run completes (counter = 3)

✗ Wrong:
   Queue Prompt → Just run once (counter stays at 1)
```

---

### ❓ "How do I reset the counter?"

**Two ways:**

1. **Set `reset_counter` to `True`** (checkbox)
   - Next run will start at iteration 1

2. **Restart ComfyUI**
   - Counter resets when ComfyUI restarts

---

### ❓ "Syntax doesn't work"

**Check your syntax:**

```
✓ Valid:
   "1"      → Iteration 1
   "2+"     → From 2 onwards
   "1-5"    → Range 1 to 5
   "3,5,7"  → Specific: 3, 5, 7

✗ Invalid:
   "1-"     → Incomplete range
   "1 2 3"  → Use commas: "1,2,3"
   "1..5"   → Use dash: "1-5"
```

If syntax is invalid, it defaults to `"always"` (runs every iteration).

---

### ❓ "Groups still run when they shouldn't"

**Important:** This version provides **information only**.

The node tracks iterations and tells you which groups should be active, but it doesn't automatically mute/unmute groups yet.

**Current behavior:**
- ✓ Tracks iteration count
- ✓ Shows which groups should be active
- ✓ Provides status output
- ✗ Doesn't automatically mute groups

**To control execution:**
Use the `active_groups` output with conditional routing nodes or the upcoming v2.0 will add automatic muting.

---

## Advanced Usage

### Manual Iteration Override

Want to test what iteration 10 looks like without queuing 10 times?

Set `manual_iteration` to `10`:
```
manual_iteration: 10

Result:
- Acts like iteration 10
- Groups with range "10" will show active
- Groups with range "1-9" will show inactive
```

Set back to `-1` to use automatic counter.

---

### Reset Counter

Use `reset_counter` when:
- Starting a new batch
- Testing workflows
- Need to start from iteration 1 again

```
reset_counter: ☑ True

Next queue will be iteration 1
```

---

### Using With Other Nodes

**Route execution based on active groups:**

```
Sequential Group Controller
  ↓ active_groups
String Contains Check
  ↓ boolean
Switch Node → Route to different paths
```

**Display iteration info:**

```
Sequential Group Controller
  ↓ status
ShowText or Note Node
```

**Save iteration number:**

```
Sequential Group Controller
  ↓ iteration
Save to Metadata
```

---

## Quick Start Summary

1. **Create groups** in your workflow
2. **Add** Sequential Group Controller node
3. **Configure ranges** for each group (auto-discovered)
4. **Queue multiple times** to see iteration progression
5. **Check status output** to see which groups are active

That's it! The node handles iteration tracking and group detection automatically.

---

## Example Scenarios

### Scenario 1: Image Generation Pipeline

```yaml
Groups:
  - "Load Models"        → "1"       # Once at start
  - "Generate Images"    → "2-100"   # Main generation
  - "Upscale Results"    → "101"     # After 100 images

Workflow:
  Queue 101 times total
  - Run 1: Load models
  - Run 2-100: Generate 99 images
  - Run 101: Upscale all results
```

### Scenario 2: Batch Processing with Checkpoints

```yaml
Groups:
  - "Process"     → "always"      # Every iteration
  - "Checkpoint"  → "10,20,30"    # Every 10 iterations

Workflow:
  Queue 30 times
  - Runs 1-9: Process only
  - Run 10: Process + Checkpoint
  - Runs 11-19: Process only
  - Run 20: Process + Checkpoint
  - Runs 21-29: Process only
  - Run 30: Process + Checkpoint
```

### Scenario 3: Quality Progression

```yaml
Groups:
  - "Low Quality (Test)"    → "1-3"     # First 3 for testing
  - "Medium Quality"        → "4-6"     # Next 3 for preview
  - "High Quality (Final)"  → "7+"      # Rest at full quality

Workflow:
  Queue 10 times
  - Runs 1-3: Fast low-quality tests
  - Runs 4-6: Medium quality previews
  - Runs 7-10: High quality finals
```

---

## Next Steps

- Load `workflows/DEMO_WORKFLOW.json` or `workflows/ONE_THEN_LOOP_WORKFLOW.json` to see it in action
- Experiment with different range syntax
- Check the README for more advanced features
- Report issues or request features on GitHub

Happy workflow automating! 🚀
