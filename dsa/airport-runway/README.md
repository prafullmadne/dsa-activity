# ✈️ Airport Runway — Priority Queue & Min-Heap DSA Game

An interactive, colorful, cartoon-style educational game that demonstrates how a **Priority Queue implemented using a Binary Min-Heap** works, through an airport landing simulation.

> **DSA Activity — Data Structures and Algorithms**
> Built with HTML5, CSS3, JavaScript, and C.

---

## 📋 Table of Contents

1. [How to Run](#how-to-run)
2. [Project Structure](#project-structure)
3. [Game Overview](#game-overview)
4. [Priority Queue Implementation](#priority-queue-implementation)
5. [Compiling the C Code](#compiling-the-c-code)
6. [WebAssembly Instructions](#webassembly-instructions)
7. [Test Cases](#test-cases)
8. [Time Complexity Analysis](#time-complexity-analysis)
9. [DSA Viva Questions & Answers](#dsa-viva-questions--answers)

---

## 🚀 How to Run

### Browser Game (No Build Required)

1. Navigate to the `airport-runway` folder.
2. Open `index.html` in any modern web browser (Chrome, Firefox, Edge).
3. Click **Start Game** and play!

> **Note:** The game uses a JavaScript implementation of the Min-Heap that is algorithmically identical to the C version. No compilation needed for the browser game.

### C Standalone Demo

```bash
cd c
gcc -o airport main.c priority_queue.c -Wall
./airport          # Linux/Mac
airport.exe        # Windows
```

This runs all 8 test cases and a complex simulation scenario.

---

## 📂 Project Structure

```
airport-runway/
│
├── index.html              # Main game HTML
├── README.md               # This file
│
├── css/
│   └── style.css           # All styling and animations
│
├── js/
│   ├── heap.js             # Binary Min-Heap (mirrors C implementation)
│   └── game.js             # Game logic, UI, animations, sounds
│
├── c/
│   ├── priority_queue.h    # C header — struct definitions & prototypes
│   ├── priority_queue.c    # C implementation — all heap operations
│   └── main.c              # Standalone demo with test cases
│
└── wasm/                   # (Generated) WebAssembly output
    └── (see WASM instructions below)
```

---

## 🎮 Game Overview

You are an **Air Traffic Controller**. Planes circle the airport and you must land them in the correct **priority order**.

### Priority Rules

| Priority | Rule |
|----------|------|
| 1 (Highest) | Emergency planes ALWAYS land first |
| 2 | Lower fuel = higher priority |
| 3 (Tie-break) | Earlier arrival time = higher priority |

### How to Play

1. Planes arrive randomly and are inserted into the **priority queue**.
2. Fuel decreases over time — planes become more urgent!
3. **Click a plane** to select it.
4. Press **LAND** to attempt landing.
5. If you picked the highest-priority plane → ✅ Correct! Points awarded.
6. If you picked wrong → ❌ Crash! You lose a life.
7. If a plane reaches 0% fuel → 💥 Auto-crash! Life lost.
8. Game ends when all 3 lives are lost.

### Difficulty Levels

| Setting | Easy | Medium | Hard |
|---------|------|--------|------|
| Fuel drain | 0.12%/s | 0.30%/s | 0.55%/s |
| Emergency chance | 10% | 20% | 35% |
| Max planes | 6 | 8 | 10 |
| Arrival interval | 7-12s | 4.5-8s | 2.5-5s |

---

## 🏗️ Priority Queue Implementation

### Data Structure: Binary Min-Heap

```
        [Emergency, 85%]      ← Root = Highest Priority
        /                \
   [Normal, 25%]    [Normal, 60%]
   /
[Normal, 85%]
```

**Array Representation:**  
`[Emergency:85%, Normal:25%, Normal:60%, Normal:85%]`

For node at index `i`:
- **Parent:** `(i - 1) / 2`
- **Left Child:** `2 * i + 1`
- **Right Child:** `2 * i + 2`

### C Functions

| Function | Description | Time |
|----------|-------------|------|
| `initHeap()` | Initialize empty heap | O(1) |
| `insertPlane()` | Add a plane + heapifyUp | O(log n) |
| `extractMin()` | Remove highest-priority + heapifyDown | O(log n) |
| `heapifyUp()` | Bubble element up after insert | O(log n) |
| `heapifyDown()` | Sink element down after extract | O(log n) |
| `peekMin()` | View top without removing | O(1) |
| `isEmpty()` | Check if heap is empty | O(1) |
| `getHeapSize()` | Current number of elements | O(1) |
| `updateFuel()` | Update fuel + re-heapify | O(n) |
| `removePlane()` | Remove specific plane | O(n) |
| `displayHeap()` | Print heap contents | O(n) |

### Comparator Logic

```c
int comparePlanes(const Plane* a, const Plane* b) {
    // Rule 1: Emergency ALWAYS first
    if (a->is_emergency && !b->is_emergency) return -1;
    if (!a->is_emergency && b->is_emergency) return 1;
    // Rule 2: Lower fuel = higher priority
    if (a->fuel_level != b->fuel_level)
        return a->fuel_level - b->fuel_level;
    // Rule 3: Earlier arrival first (FIFO)
    return a->arrival_time - b->arrival_time;
}
```

---

## ⚙️ Compiling the C Code

### GCC (Linux/Mac/Windows with MinGW)

```bash
cd c
gcc -o airport main.c priority_queue.c -Wall -std=c99
./airport
```

### MSVC (Windows)

```cmd
cd c
cl /W4 main.c priority_queue.c /Fe:airport.exe
airport.exe
```

---

## 🌐 WebAssembly Instructions

To compile the C code to WebAssembly using Emscripten:

### 1. Install Emscripten

```bash
git clone https://github.com/emscripten-core/emsdk.git
cd emsdk
./emsdk install latest
./emsdk activate latest
source ./emsdk_env.sh
```

### 2. Compile

```bash
cd c
emcc priority_queue.c -o ../wasm/priority_queue.js \
  -s EXPORTED_FUNCTIONS="['_initHeap','_insertPlane','_extractMin','_peekMin','_isEmpty','_getHeapSize','_updateFuel','_removePlane','_displayHeap','_malloc','_free']" \
  -s EXPORTED_RUNTIME_METHODS="['ccall','cwrap','getValue','setValue']" \
  -s MODULARIZE=1 \
  -s EXPORT_NAME="PriorityQueueModule" \
  -s ALLOW_MEMORY_GROWTH=1
```

### 3. Use in Browser

```javascript
PriorityQueueModule().then(Module => {
    const insertPlane = Module.cwrap('insertPlane', 'number',
        ['number', 'number', 'number', 'number', 'number']);
    const extractMin = Module.cwrap('extractMin', 'number', ['number']);
    // ... use the C functions via WASM
});
```

---

## ✅ Test Cases

All test cases are implemented in `c/main.c` and verified:

| # | Test | Expected Result |
|---|------|----------------|
| 1 | Emergency (85% fuel) vs Normal (10% fuel) | Emergency lands first |
| 2 | Normal 20% fuel vs Normal 75% fuel | 20% lands first |
| 3 | Two emergencies, same fuel | Earlier arrival first |
| 4 | Two normals, same fuel | Earlier arrival first |
| 5 | Plane fuel reaches 0% | Auto-crash, removed from queue |
| 6 | Player selects wrong plane | Life deducted, wrong plane crashes |
| 7 | Empty priority queue | Handled gracefully, no errors |
| 8 | Maximum heap capacity (20) | Extra insertion rejected |

---

## ⏱️ Time Complexity Analysis

| Operation | Time | Space | Why |
|-----------|------|-------|-----|
| `insertPlane` | **O(log n)** | O(1) | HeapifyUp traverses tree height |
| `extractMin` | **O(log n)** | O(1) | HeapifyDown traverses tree height |
| `heapifyUp` | **O(log n)** | O(1) | At most log₂(n) comparisons |
| `heapifyDown` | **O(log n)** | O(1) | At most log₂(n) comparisons |
| `peekMin` | **O(1)** | O(1) | Direct array access |
| `isEmpty` | **O(1)** | O(1) | Check size variable |
| `updateFuel` | **O(n)** | O(1) | Linear search + heapify |
| Overall Space | - | **O(n)** | Array of n elements |

**Why Binary Heap over other structures?**
- Sorted Array: Insert is O(n) — too slow for frequent arrivals
- Linked List: Finding min is O(n) — too slow for landing decisions
- **Binary Heap: Both insert and extract are O(log n) — optimal balance!**

---

## 📝 DSA Viva Questions & Answers

### Q1: What is a Priority Queue?
**A:** A priority queue is an abstract data type where each element has a priority. Elements with higher priority are served first, regardless of their insertion order. It supports `insert` and `extractMin`/`extractMax` operations.

### Q2: What is a Binary Min-Heap?
**A:** A binary min-heap is a complete binary tree stored as an array, where every parent node has a value less than or equal to its children. The minimum element is always at the root (index 0).

### Q3: Why is a heap stored as an array instead of a linked tree?
**A:** Array storage gives O(1) access to parent and children via index arithmetic, better cache locality, no pointer overhead, and guaranteed O(n) space with no fragmentation.

### Q4: What is the time complexity of insertion in a min-heap?
**A:** O(log n). The new element is placed at the end of the array, then "bubbled up" (heapifyUp) by comparing with its parent and swapping if necessary. The maximum number of swaps equals the height of the tree, which is ⌊log₂(n)⌋.

### Q5: What is the time complexity of extracting the minimum?
**A:** O(log n). The root is removed, the last element replaces it, then it "sinks down" (heapifyDown) by comparing with children and swapping with the smaller child. Maximum swaps = tree height.

### Q6: Explain heapifyUp.
**A:** HeapifyUp starts from a given index and compares the element with its parent at `(i-1)/2`. If the element has higher priority, they swap, and the process repeats with the parent's index. It stops when the element reaches the root or the heap property is satisfied.

### Q7: Explain heapifyDown.
**A:** HeapifyDown starts from a given index and compares with both children (`2i+1` and `2i+2`). It swaps with the highest-priority child (smallest value in min-heap) and recurses on that child. It stops at a leaf or when the heap property holds.

### Q8: Why is a heap suitable for airport runway management?
**A:** Airport runway management requires frequently adding new planes (O(log n) insert) and quickly identifying the most urgent plane (O(1) peek, O(log n) extract). A heap provides the optimal balance for both operations, unlike sorted arrays (O(n) insert) or unsorted lists (O(n) find-min).

### Q9: What happens when a plane's fuel changes?
**A:** The fuel update changes the plane's priority. We find the plane (O(n) search), update its fuel, then call heapifyUp if fuel decreased (higher priority) or heapifyDown if fuel increased (lower priority) to restore the heap property.

### Q10: How does the comparator handle multiple priority criteria?
**A:** The comparator uses a 3-level comparison:
1. Emergency status (emergency always wins)
2. Fuel level (lower fuel = higher priority)
3. Arrival time (earlier = higher priority, as a tie-breaker)
This ensures a total ordering consistent with the airport's real needs.

### Q11: What is the difference between a min-heap and a max-heap?
**A:** In a min-heap, the parent is ≤ children (minimum at root). In a max-heap, the parent is ≥ children (maximum at root). We use a min-heap because the "minimum" priority value represents the most urgent plane.

### Q12: What is the space complexity of this implementation?
**A:** O(n) for n planes. We use a fixed-size array of MAX_HEAP_SIZE = 20, so the actual space is O(1) since the maximum is a constant. Each plane stores 4 integers (flight_id, fuel_level, is_emergency, arrival_time).

### Q13: Can a heap have duplicate priorities?
**A:** Yes. The heap property only requires parent ≤ children, so duplicates are allowed. Our arrival_time tie-breaker ensures a deterministic ordering even when fuel levels and emergency status are identical.

### Q14: What is the height of a binary heap with n elements?
**A:** ⌊log₂(n)⌋. Since a binary heap is a complete binary tree, it is always balanced, guaranteeing logarithmic height regardless of input order.

### Q15: How is this project structured for the web?
**A:** The C code (priority_queue.c/h) contains the canonical heap implementation. A JavaScript version (heap.js) mirrors the exact same algorithm for browser use. The game logic (game.js) handles UI, animations, and game mechanics. The C code can be compiled to WebAssembly using Emscripten for direct browser integration.

---

## 🎓 Credits

Built as a college DSA activity project demonstrating Priority Queue implementation using Binary Min-Heap in C programming language.

**Data Structure:** Priority Queue (Binary Min-Heap)  
**Language:** C (core algorithm), JavaScript (game UI), HTML5/CSS3 (interface)
