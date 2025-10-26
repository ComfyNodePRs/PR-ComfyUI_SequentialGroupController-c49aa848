# Sequential Group Controller - Quick Start

## 🎯 What Does This Do?

**In one sentence:** Control which groups of nodes run on each iteration when you queue your workflow multiple times.

## 🚀 5-Minute Tutorial

### Step 1: Install (1 minute)

```bash
cd ComfyUI/custom_nodes/
cp -r /path/to/ComfyUI_SequentialGroupController .
# Restart ComfyUI
```

### Step 2: Create Groups (2 minutes)

In your ComfyUI workflow:

1. **Select some nodes** (drag box around them)
2. **Right-click** on the canvas
3. **Add to Group** → **New Group**
4. **Double-click group title** to rename it

Repeat to create 2-3 groups. Example:
- Group 1: "Setup"
- Group 2: "Main Process"
- Group 3: "Cleanup"

### Step 3: Add the Controller (1 minute)

1. **Add Node** → Search for "Sequential"
2. Add **"🔄 Sequential Group Controller"**
3. The node **automatically discovers** your groups!

You'll see text fields appear for each group:
```
┌──────────────────────────────────┐
│ Sequential Group Controller      │
├──────────────────────────────────┤
│ Setup:          [________]       │ ← Type range here
│ Main Process:   [________]       │ ← Type range here
│ Cleanup:        [________]       │ ← Type range here
└──────────────────────────────────┘
```

### Step 4: Configure Ranges (1 minute)

Click in each text field and type:

- **Setup:** `1` (runs once on first queue)
- **Main Process:** `2+` (runs from 2nd queue onwards)
- **Cleanup:** `never` (manual control)

### Step 5: Queue Multiple Times

Press **"Queue Prompt"** multiple times:

**Queue 1:** Status shows `Setup[1]:✓ Main Process[2+]:✗ Cleanup[never]:✗`
→ Only Setup is active ✓

**Queue 2:** Status shows `Setup[1]:✗ Main Process[2+]:✓ Cleanup[never]:✗`
→ Only Main Process is active ✓

**Queue 3:** Status shows `Setup[1]:✗ Main Process[2+]:✓ Cleanup[never]:✗`
→ Main Process continues ✓

---

## 💡 Range Syntax Reference

Type these in the text fields:

| Type | Meaning |
|------|---------|
| `1` | Only iteration 1 |
| `2+` | From iteration 2 onwards |
| `1-5` | Iterations 1, 2, 3, 4, 5 |
| `3,5,7` | Only iterations 3, 5, 7 |
| `always` | Every iteration |
| `never` | Never run |

---

## 🎨 Visual Example

```
WORKFLOW SETUP:
┌────────────────────────┐
│ GROUP: "Setup"         │ ← Range: "1"
│  • Load Model          │
│  • Initialize          │
└────────────────────────┘

┌────────────────────────┐
│ GROUP: "Main Process"  │ ← Range: "2+"
│  • Generate Image      │
│  • Apply Effects       │
└────────────────────────┘

┌────────────────────────┐
│ GROUP: "Save Results"  │ ← Range: "10"
│  • Save Image          │
│  • Export Metadata     │
└────────────────────────┘

CONTROLLER NODE:
┌──────────────────────────────────────┐
│ 🔄 Sequential Group Controller       │
├──────────────────────────────────────┤
│ Setup:          [1              ]    │
│ Main Process:   [2+             ]    │
│ Save Results:   [10             ]    │
├──────────────────────────────────────┤
│ Outputs:                             │
│  iteration:      1                   │
│  status:         "Iter 1 | Setup..."│
│  active_groups:  "Setup"             │
└──────────────────────────────────────┘

WHAT HAPPENS:
Iteration 1:  Setup runs         → Initialize everything
Iteration 2:  Main Process runs  → Generate image
Iteration 3:  Main Process runs  → Generate another image
Iteration 4:  Main Process runs  → Generate another image
...
Iteration 10: Main Process + Save Results → Generate + Save!
```

---

## ❓ Common Questions

### Q: How do I reset the counter?

**A:** Set the `reset_counter` checkbox to `True`, then queue once. Next run starts at 1.

### Q: Groups don't appear in the node?

**A:** Right-click the node → **"🔄 Refresh Groups"**

### Q: What if I type invalid syntax?

**A:** It defaults to `"always"` (runs every iteration). Check the console for warnings.

### Q: Can I test without queuing 10 times?

**A:** Yes! Set `manual_iteration` to the iteration number you want to test (e.g., 10).

### Q: Does this actually mute the groups?

**A:** Currently, it provides **information only** about which groups should be active. Use the outputs to control execution with conditional nodes. Automatic muting is planned for v2.0.

---

## 📚 Learn More

- **Detailed Guide:** [HOW_IT_WORKS.md](HOW_IT_WORKS.md)
- **Full Documentation:** [README.md](README.md)
- **Demo Workflows:** Load `workflows/DEMO_WORKFLOW.json` or `workflows/ONE_THEN_LOOP_WORKFLOW.json`

---

## 🎯 Common Use Cases

### Use Case 1: One-time Setup
```
Setup:     "1"     → Load models once
Process:   "2+"    → Generate forever
```

### Use Case 2: Batch Processing
```
Process:      "1-100"   → Process 100 items
Checkpoint:   "10,20,30,40,50"  → Save every 10
```

### Use Case 3: A/B Testing
```
Variant A:  "1,3,5,7,9"   → Odd iterations
Variant B:  "2,4,6,8,10"  → Even iterations
```

---

## 🔧 Troubleshooting

### Node not appearing?
- Make sure you restarted ComfyUI after installation
- Check console for errors
- Look in `SequentialGroupController` category

### Counter not incrementing?
- You need to **queue the workflow multiple times**
- One queue = one iteration
- Not just run once!

### Syntax not working?
- Use `1` not `"1"` (no quotes needed in the text field)
- Use `-` for ranges: `1-5`
- Use `+` for onwards: `2+`
- Use `,` for specific: `3,5,7`

---

That's it! You're ready to use Sequential Group Controller. 🎉

For detailed explanations, read [HOW_IT_WORKS.md](HOW_IT_WORKS.md).
