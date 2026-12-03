/*
 * ============================================================
 * AIRPORT RUNWAY - Priority Queue using Binary Min-Heap
 * ============================================================
 * Implementation File: priority_queue.c
 *
 * This file implements all Binary Min-Heap operations for the
 * Airport Runway priority queue system.
 *
 * TIME COMPLEXITY ANALYSIS:
 * ─────────────────────────────────────────────────────────────
 * Operation       | Time        | Explanation
 * ─────────────────────────────────────────────────────────────
 * initHeap()      | O(1)        | Simple variable assignment
 * comparePlanes() | O(1)        | Constant-time comparisons
 * insertPlane()   | O(log n)    | Append + heapifyUp (tree height)
 * extractMin()    | O(log n)    | Swap root + heapifyDown
 * heapifyUp()     | O(log n)    | Traverse leaf → root path
 * heapifyDown()   | O(log n)    | Traverse root → leaf path
 * peekMin()       | O(1)        | Direct array access at index 0
 * displayHeap()   | O(n)        | Iterate over all elements
 * isEmpty()       | O(1)        | Check size variable
 * getHeapSize()   | O(1)        | Return size variable
 * updateFuel()    | O(n)        | Linear search + O(log n) heapify
 * removePlane()   | O(n)        | Linear search + O(log n) heapify
 * ─────────────────────────────────────────────────────────────
 *
 * SPACE COMPLEXITY: O(n) where n = number of planes in the heap
 *                   (using fixed-size array of MAX_HEAP_SIZE)
 *
 * ============================================================
 */

#include "priority_queue.h"

/* ==================== Helper Functions (Static) ==================== */

/* Get the index of a node's parent */
static int parent(int i) {
    return (i - 1) / 2;
}

/* Get the index of a node's left child */
static int leftChild(int i) {
    return 2 * i + 1;
}

/* Get the index of a node's right child */
static int rightChild(int i) {
    return 2 * i + 2;
}

/* Swap two Plane elements in the heap array */
static void swap(Plane* a, Plane* b) {
    Plane temp = *a;
    *a = *b;
    *b = temp;
}

/* ==================== Core Heap Operations ==================== */

/*
 * initHeap - Initialize the heap.
 * Sets the size to 0, making the heap empty.
 */
void initHeap(MinHeap* heap) {
    if (heap == NULL) return;
    heap->size = 0;
    /* Zero out the array for safety */
    memset(heap->planes, 0, sizeof(heap->planes));
}

/*
 * comparePlanes - Compare two planes using the priority rules.
 *
 * Priority Rules (in order of precedence):
 *   1. Emergency planes have higher priority than non-emergency.
 *   2. Lower fuel level = higher priority (more urgent).
 *   3. Earlier arrival time = higher priority (FIFO for ties).
 *
 * Returns:
 *   < 0 if plane 'a' has HIGHER priority (should be closer to root)
 *   > 0 if plane 'b' has HIGHER priority
 *     0 if they have equal priority
 */
int comparePlanes(const Plane* a, const Plane* b) {
    /* Rule 1: Emergency planes always come first */
    if (a->is_emergency && !b->is_emergency) return -1;  /* a wins */
    if (!a->is_emergency && b->is_emergency) return 1;   /* b wins */

    /* Rule 2: Lower fuel = higher priority (more urgent) */
    if (a->fuel_level != b->fuel_level) {
        return a->fuel_level - b->fuel_level;
    }

    /* Rule 3: Earlier arrival = higher priority */
    return a->arrival_time - b->arrival_time;
}

/*
 * heapifyUp - Bubble an element up to restore the min-heap property.
 *
 * Starting from 'index', compare with the parent. If the current
 * element has higher priority (smaller value from comparePlanes),
 * swap with parent and continue upward.
 *
 * This is called after insertion (new element placed at the end).
 *
 * Visualization (inserting emergency plane):
 *   Before:          After heapifyUp:
 *       [60%]            [EMRG]
 *      /     \           /     \
 *   [40%]  [80%]     [40%]  [80%]
 *    /                 /
 *  [EMRG]           [60%]
 */
void heapifyUp(MinHeap* heap, int index) {
    while (index > 0) {
        int parentIdx = parent(index);

        /* If current node has higher priority than parent, swap */
        if (comparePlanes(&heap->planes[index], &heap->planes[parentIdx]) < 0) {
            swap(&heap->planes[index], &heap->planes[parentIdx]);
            index = parentIdx;  /* Move up to parent's position */
        } else {
            break;  /* Heap property satisfied */
        }
    }
}

/*
 * heapifyDown - Sink an element down to restore the min-heap property.
 *
 * Starting from 'index', compare with both children. Swap with the
 * child that has the highest priority (smallest comparator value)
 * and continue downward.
 *
 * This is called after extraction (last element moved to root).
 *
 * Visualization (after extracting root):
 *   Before:          After heapifyDown:
 *       [80%]            [25%]
 *      /     \           /     \
 *   [25%]  [60%]     [80%]  [60%]
 */
void heapifyDown(MinHeap* heap, int index) {
    int smallest = index;
    int left = leftChild(index);
    int right = rightChild(index);

    /* Check if left child has higher priority */
    if (left < heap->size &&
        comparePlanes(&heap->planes[left], &heap->planes[smallest]) < 0) {
        smallest = left;
    }

    /* Check if right child has higher priority */
    if (right < heap->size &&
        comparePlanes(&heap->planes[right], &heap->planes[smallest]) < 0) {
        smallest = right;
    }

    /* If a child has higher priority, swap and continue */
    if (smallest != index) {
        swap(&heap->planes[index], &heap->planes[smallest]);
        heapifyDown(heap, smallest);  /* Recurse on the swapped child */
    }
}

/*
 * insertPlane - Insert a new plane into the min-heap.
 *
 * Steps:
 *   1. Check if heap is full (boundary check).
 *   2. Place the new plane at the end of the array.
 *   3. Increment the heap size.
 *   4. Call heapifyUp to restore the min-heap property.
 *
 * Returns 0 on success, -1 if the heap is full.
 */
int insertPlane(MinHeap* heap, int flight_id, int fuel_level,
                int is_emergency, int arrival_time) {
    /* Boundary check: prevent overflow */
    if (heap->size >= MAX_HEAP_SIZE) {
        printf("[ERROR] Heap is full! Cannot insert Flight A%d.\n", flight_id);
        return -1;
    }

    /* Create the new plane */
    Plane newPlane;
    newPlane.flight_id = flight_id;
    newPlane.fuel_level = fuel_level;
    newPlane.is_emergency = is_emergency;
    newPlane.arrival_time = arrival_time;

    /* Step 1: Place at the end of the array */
    int insertIdx = heap->size;
    heap->planes[insertIdx] = newPlane;
    heap->size++;

    /* Step 2: Restore heap property by bubbling up */
    heapifyUp(heap, insertIdx);

    printf("[INSERT] Flight A%d | Fuel: %d%% | %s | Position in heap: will settle via heapifyUp\n",
           flight_id, fuel_level, is_emergency ? "EMERGENCY" : "Normal");

    return 0;
}

/*
 * extractMin - Remove and return the highest-priority plane.
 *
 * Steps:
 *   1. Save the root element (index 0) — this is the min.
 *   2. Move the last element to the root position.
 *   3. Decrement the heap size.
 *   4. Call heapifyDown on the root to restore the min-heap property.
 *
 * Returns the extracted Plane, or a Plane with flight_id = -1 if empty.
 */
Plane extractMin(MinHeap* heap) {
    Plane emptyPlane = {-1, -1, 0, -1};

    /* Check if heap is empty */
    if (isEmpty(heap)) {
        printf("[ERROR] Heap is empty! No plane to extract.\n");
        return emptyPlane;
    }

    /* Step 1: Save the root (highest-priority plane) */
    Plane minPlane = heap->planes[0];

    /* Step 2: Move last element to root */
    heap->size--;
    if (heap->size > 0) {
        heap->planes[0] = heap->planes[heap->size];
        /* Step 3: Restore heap property by sinking down */
        heapifyDown(heap, 0);
    }

    printf("[EXTRACT] Flight A%d | Fuel: %d%% | %s\n",
           minPlane.flight_id, minPlane.fuel_level,
           minPlane.is_emergency ? "EMERGENCY" : "Normal");

    return minPlane;
}

/*
 * peekMin - View the highest-priority plane without removing it.
 * Simply returns the root element (index 0).
 */
Plane peekMin(const MinHeap* heap) {
    Plane emptyPlane = {-1, -1, 0, -1};
    if (isEmpty(heap)) return emptyPlane;
    return heap->planes[0];
}

/*
 * displayHeap - Print the entire heap contents to stdout.
 * Shows each plane's position, flight ID, fuel, emergency status, and arrival.
 */
void displayHeap(const MinHeap* heap) {
    printf("\n╔═══════════════════════════════════════════════╗\n");
    printf("║       PRIORITY QUEUE (Binary Min-Heap)        ║\n");
    printf("╠═══════════════════════════════════════════════╣\n");
    printf("║  Size: %d / %d                                \n", heap->size, MAX_HEAP_SIZE);
    printf("╠═══════════════════════════════════════════════╣\n");

    if (isEmpty(heap)) {
        printf("║  (empty - no planes in queue)                 ║\n");
    } else {
        printf("║  Idx | Flight  | Fuel | Status    | Arrival   ║\n");
        printf("║──────┼─────────┼──────┼───────────┼─────────  ║\n");
        for (int i = 0; i < heap->size; i++) {
            printf("║  [%2d] | A%-5d | %3d%% | %-9s | %3d       ║\n",
                   i,
                   heap->planes[i].flight_id,
                   heap->planes[i].fuel_level,
                   heap->planes[i].is_emergency ? "EMERGENCY" : "Normal",
                   heap->planes[i].arrival_time);
        }
    }
    printf("╚═══════════════════════════════════════════════╝\n\n");
}

/*
 * isEmpty - Check whether the heap is empty.
 */
int isEmpty(const MinHeap* heap) {
    return heap->size == 0;
}

/*
 * getHeapSize - Get the current number of planes in the heap.
 */
int getHeapSize(const MinHeap* heap) {
    return heap->size;
}

/*
 * updateFuel - Update the fuel level of a specific plane.
 *
 * Since fuel level affects priority, we must re-heapify after updating.
 * If fuel decreased, the plane becomes more urgent → heapifyUp.
 * If fuel increased, the plane becomes less urgent → heapifyDown.
 */
int updateFuel(MinHeap* heap, int flight_id, int new_fuel) {
    /* Linear search for the plane - O(n) */
    for (int i = 0; i < heap->size; i++) {
        if (heap->planes[i].flight_id == flight_id) {
            int old_fuel = heap->planes[i].fuel_level;
            heap->planes[i].fuel_level = new_fuel;

            /* Re-heapify based on whether priority increased or decreased */
            if (new_fuel < old_fuel) {
                heapifyUp(heap, i);    /* Higher priority → bubble up */
            } else if (new_fuel > old_fuel) {
                heapifyDown(heap, i);  /* Lower priority → sink down */
            }
            return 0;  /* Success */
        }
    }
    return -1;  /* Plane not found */
}

/*
 * removePlane - Remove a specific plane from the heap by flight_id.
 *
 * Steps:
 *   1. Find the plane via linear search.
 *   2. Replace it with the last element.
 *   3. Shrink the heap.
 *   4. Heapify both up and down from the replaced position.
 */
int removePlane(MinHeap* heap, int flight_id) {
    /* Linear search for the plane - O(n) */
    for (int i = 0; i < heap->size; i++) {
        if (heap->planes[i].flight_id == flight_id) {
            /* Replace with last element */
            heap->size--;
            if (i < heap->size) {
                heap->planes[i] = heap->planes[heap->size];
                /* Heapify in both directions to maintain property */
                heapifyUp(heap, i);
                heapifyDown(heap, i);
            }
            printf("[REMOVE] Flight A%d removed from queue.\n", flight_id);
            return 0;  /* Success */
        }
    }
    printf("[ERROR] Flight A%d not found in queue.\n", flight_id);
    return -1;  /* Not found */
}
