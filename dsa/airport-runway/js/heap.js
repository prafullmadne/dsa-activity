/*
 * ============================================================
 * AIRPORT RUNWAY - Binary Min-Heap (JavaScript Implementation)
 * ============================================================
 *
 * This file implements the EXACT SAME Binary Min-Heap algorithm
 * as the C implementation (priority_queue.c). It mirrors the C
 * code function-by-function for browser use.
 *
 * NOTE: This is NOT a simulation using JavaScript arrays.
 * This is a proper Binary Min-Heap with:
 *   - heapifyUp (bubble-up after insertion)
 *   - heapifyDown (sink-down after extraction)
 *   - Proper comparator with 3-level priority rules
 *
 * The C source code (c/priority_queue.c) is the canonical
 * implementation for the DSA project. This JS version runs
 * in the browser when WebAssembly compilation is not available.
 *
 * TIME COMPLEXITIES (same as C version):
 *   insert()     - O(log n)
 *   extractMin() - O(log n)
 *   heapifyUp()  - O(log n)
 *   heapifyDown()- O(log n)
 *   peekMin()    - O(1)
 *   isEmpty()    - O(1)
 *   getSize()    - O(1)
 *   updateFuel() - O(n)
 *   remove()     - O(n)
 *
 * ============================================================
 */

const MAX_HEAP_SIZE = 20;

class MinHeap {
    constructor() {
        this.heap = [];  /* Array-based heap storage */
    }

    /* ==================== Comparator ==================== */

    /**
     * comparePlanes - Compare two planes using priority rules.
     *
     * Priority Rules (in order):
     *   1. Emergency planes ALWAYS come first.
     *   2. Lower fuel level = higher priority.
     *   3. Earlier arrival time = higher priority (FIFO tie-break).
     *
     * @param {Object} a - First plane
     * @param {Object} b - Second plane
     * @returns {number} Negative if a has higher priority, positive if b does
     */
    comparePlanes(a, b) {
        /* Rule 1: Emergency planes have highest priority */
        if (a.isEmergency && !b.isEmergency) return -1;
        if (!a.isEmergency && b.isEmergency) return 1;

        /* Rule 2: Lower fuel = higher priority (more urgent) */
        if (a.fuelLevel !== b.fuelLevel) {
            return a.fuelLevel - b.fuelLevel;
        }

        /* Rule 3: Earlier arrival = higher priority */
        return a.arrivalTime - b.arrivalTime;
    }

    /* ==================== Heap Operations ==================== */

    /**
     * heapifyUp - Bubble an element up to maintain min-heap property.
     * Called after insertion.
     *
     * Starting from the given index, compare with parent.
     * If current has higher priority, swap and continue upward.
     *
     * Time Complexity: O(log n) - traverses at most the height of the tree
     */
    heapifyUp(index) {
        while (index > 0) {
            const parentIdx = Math.floor((index - 1) / 2);

            if (this.comparePlanes(this.heap[index], this.heap[parentIdx]) < 0) {
                /* Current node has higher priority → swap with parent */
                [this.heap[index], this.heap[parentIdx]] =
                    [this.heap[parentIdx], this.heap[index]];
                index = parentIdx;
            } else {
                break;  /* Heap property satisfied */
            }
        }
    }

    /**
     * heapifyDown - Sink an element down to maintain min-heap property.
     * Called after extraction.
     *
     * Starting from the given index, compare with both children.
     * Swap with the highest-priority child and continue downward.
     *
     * Time Complexity: O(log n) - traverses at most the height of the tree
     */
    heapifyDown(index) {
        const size = this.heap.length;
        let smallest = index;
        const left = 2 * index + 1;
        const right = 2 * index + 2;

        /* Check left child */
        if (left < size && this.comparePlanes(this.heap[left], this.heap[smallest]) < 0) {
            smallest = left;
        }

        /* Check right child */
        if (right < size && this.comparePlanes(this.heap[right], this.heap[smallest]) < 0) {
            smallest = right;
        }

        /* If a child has higher priority, swap and recurse */
        if (smallest !== index) {
            [this.heap[index], this.heap[smallest]] =
                [this.heap[smallest], this.heap[index]];
            this.heapifyDown(smallest);
        }
    }

    /**
     * insert - Insert a new plane into the min-heap.
     *
     * Steps:
     *   1. Check capacity.
     *   2. Add plane at the end of the array.
     *   3. Call heapifyUp to restore min-heap property.
     *
     * Time Complexity: O(log n)
     * @returns {boolean} true on success, false if heap is full
     */
    insert(plane) {
        if (this.heap.length >= MAX_HEAP_SIZE) {
            console.warn(`Heap full! Cannot insert Flight A${plane.flightId}`);
            return false;
        }

        /* Add a copy of the plane at the end */
        this.heap.push({ ...plane });

        /* Restore heap property */
        this.heapifyUp(this.heap.length - 1);

        return true;
    }

    /**
     * extractMin - Remove and return the highest-priority plane.
     *
     * Steps:
     *   1. Save the root (index 0).
     *   2. Move last element to root.
     *   3. Remove the last position.
     *   4. Call heapifyDown on root to restore property.
     *
     * Time Complexity: O(log n)
     * @returns {Object|null} The highest-priority plane, or null if empty
     */
    extractMin() {
        if (this.isEmpty()) return null;

        const min = this.heap[0];

        /* Move last element to root */
        this.heap[0] = this.heap[this.heap.length - 1];
        this.heap.pop();

        /* Restore heap property */
        if (this.heap.length > 0) {
            this.heapifyDown(0);
        }

        return min;
    }

    /**
     * peekMin - View the highest-priority plane without removing it.
     * Time Complexity: O(1)
     */
    peekMin() {
        return this.isEmpty() ? null : this.heap[0];
    }

    /**
     * isEmpty - Check if the heap has no elements.
     * Time Complexity: O(1)
     */
    isEmpty() {
        return this.heap.length === 0;
    }

    /**
     * getSize - Return the number of planes in the heap.
     * Time Complexity: O(1)
     */
    getSize() {
        return this.heap.length;
    }

    /**
     * updateFuel - Update a plane's fuel level and re-heapify.
     *
     * Since fuel affects priority, the heap must be restructured.
     * If fuel decreased → plane is more urgent → heapifyUp.
     * If fuel increased → plane is less urgent → heapifyDown.
     *
     * Time Complexity: O(n) for search + O(log n) for heapify
     * @returns {boolean} true if plane was found and updated
     */
    updateFuel(flightId, newFuel) {
        for (let i = 0; i < this.heap.length; i++) {
            if (this.heap[i].flightId === flightId) {
                const oldFuel = this.heap[i].fuelLevel;
                this.heap[i].fuelLevel = newFuel;

                if (newFuel < oldFuel) {
                    this.heapifyUp(i);
                } else if (newFuel > oldFuel) {
                    this.heapifyDown(i);
                }
                return true;
            }
        }
        return false;
    }

    /**
     * remove - Remove a specific plane by flight ID.
     *
     * Steps:
     *   1. Find the plane (linear search).
     *   2. Replace with last element.
     *   3. Shrink the heap.
     *   4. Heapify both directions from the replaced position.
     *
     * Time Complexity: O(n) for search + O(log n) for heapify
     * @returns {boolean} true if plane was found and removed
     */
    remove(flightId) {
        for (let i = 0; i < this.heap.length; i++) {
            if (this.heap[i].flightId === flightId) {
                /* Replace with last element */
                this.heap[i] = this.heap[this.heap.length - 1];
                this.heap.pop();

                /* Re-heapify if the removed element wasn't the last */
                if (i < this.heap.length) {
                    this.heapifyUp(i);
                    this.heapifyDown(i);
                }
                return true;
            }
        }
        return false;
    }

    /**
     * getArray - Get a copy of the internal heap array.
     * Useful for displaying the raw heap structure.
     */
    getArray() {
        return this.heap.map(p => ({ ...p }));
    }

    /**
     * getSorted - Get all planes sorted by priority.
     * Creates a temporary copy of the heap and extracts all elements.
     * Useful for displaying the priority queue panel.
     *
     * Time Complexity: O(n log n)
     */
    getSorted() {
        /* Create a copy */
        const copy = new MinHeap();
        copy.heap = this.heap.map(p => ({ ...p }));

        /* Extract all in order */
        const sorted = [];
        while (!copy.isEmpty()) {
            sorted.push(copy.extractMin());
        }
        return sorted;
    }

    /**
     * clear - Remove all elements from the heap.
     */
    clear() {
        this.heap = [];
    }

    /**
     * findPlane - Find a plane by flight ID.
     * @returns {Object|null} The plane object or null
     */
    findPlane(flightId) {
        for (const plane of this.heap) {
            if (plane.flightId === flightId) return { ...plane };
        }
        return null;
    }
}
