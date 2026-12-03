/*
 * ============================================================
 * AIRPORT RUNWAY - Priority Queue using Binary Min-Heap
 * ============================================================
 * Header File: priority_queue.h
 * 
 * Data Structures and Algorithms (DSA) Project
 * Implements a Binary Min-Heap based Priority Queue for
 * managing airplane landing priorities at an airport.
 *
 * PRIORITY RULES:
 *   1. Emergency planes ALWAYS have the highest priority.
 *   2. Among non-emergency planes, lower fuel = higher priority.
 *   3. Ties are broken by arrival time (earlier arrival first).
 *
 * ============================================================
 */

#ifndef PRIORITY_QUEUE_H
#define PRIORITY_QUEUE_H

#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Maximum number of planes the heap can hold */
#define MAX_HEAP_SIZE 20

/* ==================== Data Structures ==================== */

/*
 * Plane - Represents an airplane in the priority queue.
 *
 * Fields:
 *   flight_id    - Unique flight identifier (e.g., 101 for "A101")
 *   fuel_level   - Current fuel percentage (0-100)
 *   is_emergency - 1 if the plane has declared an emergency, 0 otherwise
 *   arrival_time - Monotonic counter for tie-breaking (lower = arrived earlier)
 */
typedef struct {
    int flight_id;
    int fuel_level;
    int is_emergency;
    int arrival_time;
} Plane;

/*
 * MinHeap - Binary Min-Heap storing Plane elements.
 *
 * The heap is stored as an array where for any element at index i:
 *   Parent:      (i - 1) / 2
 *   Left child:  2 * i + 1
 *   Right child: 2 * i + 2
 *
 * The root (index 0) always holds the highest-priority plane.
 */
typedef struct {
    Plane planes[MAX_HEAP_SIZE];
    int size;
} MinHeap;

/* ==================== Function Prototypes ==================== */

/*
 * initHeap - Initialize the heap to an empty state.
 * Time Complexity: O(1)
 */
void initHeap(MinHeap* heap);

/*
 * comparePlanes - Compare two planes based on priority rules.
 * Returns: negative if 'a' has higher priority (should come first),
 *          positive if 'b' has higher priority,
 *          0 if equal priority.
 * Time Complexity: O(1)
 */
int comparePlanes(const Plane* a, const Plane* b);

/*
 * heapifyUp - Restore heap property by moving an element upward.
 * Called after insertion to maintain the min-heap invariant.
 * Time Complexity: O(log n)
 */
void heapifyUp(MinHeap* heap, int index);

/*
 * heapifyDown - Restore heap property by moving an element downward.
 * Called after extraction to maintain the min-heap invariant.
 * Time Complexity: O(log n)
 */
void heapifyDown(MinHeap* heap, int index);

/*
 * insertPlane - Insert a new airplane into the priority queue.
 * Returns: 0 on success, -1 if the heap is full.
 * Time Complexity: O(log n)
 */
int insertPlane(MinHeap* heap, int flight_id, int fuel_level,
                int is_emergency, int arrival_time);

/*
 * extractMin - Remove and return the highest-priority airplane.
 * Returns: The highest-priority Plane, or a Plane with flight_id = -1 if empty.
 * Time Complexity: O(log n)
 */
Plane extractMin(MinHeap* heap);

/*
 * peekMin - Return the highest-priority airplane without removing it.
 * Returns: The highest-priority Plane, or a Plane with flight_id = -1 if empty.
 * Time Complexity: O(1)
 */
Plane peekMin(const MinHeap* heap);

/*
 * displayHeap - Print the current state of the heap to stdout.
 * Time Complexity: O(n)
 */
void displayHeap(const MinHeap* heap);

/*
 * isEmpty - Check whether the heap contains no elements.
 * Returns: 1 if empty, 0 otherwise.
 * Time Complexity: O(1)
 */
int isEmpty(const MinHeap* heap);

/*
 * getHeapSize - Return the current number of planes in the heap.
 * Time Complexity: O(1)
 */
int getHeapSize(const MinHeap* heap);

/*
 * updateFuel - Update the fuel level of a specific plane and re-heapify.
 * Returns: 0 on success, -1 if the plane was not found.
 * Time Complexity: O(n) for search + O(log n) for heapify = O(n)
 */
int updateFuel(MinHeap* heap, int flight_id, int new_fuel);

/*
 * removePlane - Remove a specific plane by its flight_id.
 * Returns: 0 on success, -1 if the plane was not found.
 * Time Complexity: O(n) for search + O(log n) for heapify = O(n)
 */
int removePlane(MinHeap* heap, int flight_id);

#endif /* PRIORITY_QUEUE_H */
