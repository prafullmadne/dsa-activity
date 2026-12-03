/*
 * ============================================================
 * AIRPORT RUNWAY - Standalone C Demonstration Program
 * ============================================================
 * File: main.c
 *
 * This program demonstrates the Binary Min-Heap Priority Queue
 * with all required test cases for the DSA college activity.
 *
 * COMPILE:  gcc -o airport main.c priority_queue.c
 * RUN:      ./airport        (Linux/Mac)
 *           airport.exe      (Windows)
 *
 * FOR WASM: emcc -o ../wasm/priority_queue.js priority_queue.c main.c \
 *           -s EXPORTED_FUNCTIONS="['_insertPlane','_extractMin',...]" \
 *           -s EXPORTED_RUNTIME_METHODS="['ccall','cwrap']"
 *
 * ============================================================
 */

#include "priority_queue.h"

/* Print a separator line */
void printSeparator(void) {
    printf("\n════════════════════════════════════════════════\n\n");
}

/* Print test header */
void printTestHeader(int num, const char* title) {
    printf("┌──────────────────────────────────────────────┐\n");
    printf("│ TEST %d: %-38s │\n", num, title);
    printf("└──────────────────────────────────────────────┘\n");
}

/* ==================== Test Cases ==================== */

void test1_emergency_vs_normal(void) {
    MinHeap heap;
    initHeap(&heap);

    printTestHeader(1, "Emergency (85%) vs Normal (10%)");
    printf("Expected: Emergency plane (A101) lands first.\n\n");

    insertPlane(&heap, 101, 85, 1, 1);  /* Emergency, 85% fuel */
    insertPlane(&heap, 102, 10, 0, 2);  /* Normal, 10% fuel   */

    displayHeap(&heap);

    Plane p = extractMin(&heap);
    printf("→ First to land: Flight A%d (%s, Fuel: %d%%)\n",
           p.flight_id, p.is_emergency ? "EMERGENCY" : "Normal", p.fuel_level);
    printf("→ Result: %s\n", p.flight_id == 101 ? "✓ PASS" : "✗ FAIL");
}

void test2_low_vs_high_fuel(void) {
    MinHeap heap;
    initHeap(&heap);

    printTestHeader(2, "Normal 20% fuel vs Normal 75% fuel");
    printf("Expected: 20%% fuel plane (A201) lands first.\n\n");

    insertPlane(&heap, 201, 20, 0, 1);  /* Normal, 20% fuel */
    insertPlane(&heap, 202, 75, 0, 2);  /* Normal, 75% fuel */

    displayHeap(&heap);

    Plane p = extractMin(&heap);
    printf("→ First to land: Flight A%d (Fuel: %d%%)\n",
           p.flight_id, p.fuel_level);
    printf("→ Result: %s\n", p.flight_id == 201 ? "✓ PASS" : "✗ FAIL");
}

void test3_two_emergencies(void) {
    MinHeap heap;
    initHeap(&heap);

    printTestHeader(3, "Two emergency planes (FIFO)");
    printf("Expected: Earlier arrival (A301) lands first.\n\n");

    insertPlane(&heap, 301, 50, 1, 1);  /* Emergency, arrived 1st */
    insertPlane(&heap, 302, 50, 1, 2);  /* Emergency, arrived 2nd */

    displayHeap(&heap);

    Plane p = extractMin(&heap);
    printf("→ First to land: Flight A%d (Arrival: %d)\n",
           p.flight_id, p.arrival_time);
    printf("→ Result: %s\n", p.flight_id == 301 ? "✓ PASS" : "✗ FAIL");
}

void test4_equal_fuel_fifo(void) {
    MinHeap heap;
    initHeap(&heap);

    printTestHeader(4, "Two normals, same fuel (FIFO)");
    printf("Expected: Earlier arrival (A401) lands first.\n\n");

    insertPlane(&heap, 401, 45, 0, 1);  /* Normal, 45%, arrived 1st */
    insertPlane(&heap, 402, 45, 0, 2);  /* Normal, 45%, arrived 2nd */

    displayHeap(&heap);

    Plane p = extractMin(&heap);
    printf("→ First to land: Flight A%d (Arrival: %d)\n",
           p.flight_id, p.arrival_time);
    printf("→ Result: %s\n", p.flight_id == 401 ? "✓ PASS" : "✗ FAIL");
}

void test5_zero_fuel_crash(void) {
    MinHeap heap;
    initHeap(&heap);

    printTestHeader(5, "Plane reaches 0% fuel (crash)");
    printf("Simulating fuel decrease to 0%%.\n\n");

    insertPlane(&heap, 501, 5, 0, 1);  /* Normal, 5% fuel */
    insertPlane(&heap, 502, 80, 0, 2); /* Normal, 80% fuel */

    printf("Before fuel update:\n");
    displayHeap(&heap);

    /* Simulate fuel reaching 0% */
    updateFuel(&heap, 501, 0);
    printf("After A501 fuel drops to 0%%:\n");
    displayHeap(&heap);

    /* Remove crashed plane */
    removePlane(&heap, 501);
    printf("After removing crashed A501:\n");
    displayHeap(&heap);

    printf("→ Result: %s\n", getHeapSize(&heap) == 1 ? "✓ PASS" : "✗ FAIL");
}

void test6_wrong_selection(void) {
    MinHeap heap;
    initHeap(&heap);

    printTestHeader(6, "Player selects wrong airplane");
    printf("Player picks A602 but A601 has higher priority.\n\n");

    insertPlane(&heap, 601, 20, 0, 1);  /* Highest priority (lowest fuel) */
    insertPlane(&heap, 602, 60, 0, 2);  /* Lower priority */
    insertPlane(&heap, 603, 80, 0, 3);  /* Lowest priority */

    displayHeap(&heap);

    /* Check what the correct choice is */
    Plane correct = peekMin(&heap);
    printf("Correct choice (peekMin): Flight A%d\n", correct.flight_id);
    printf("Player selected: Flight A602 → WRONG!\n");

    /* Remove the incorrectly selected plane (it crashes) */
    removePlane(&heap, 602);
    printf("A602 crashed (removed). A601 stays in queue.\n");
    displayHeap(&heap);

    /* Verify A601 is still at the top */
    Plane top = peekMin(&heap);
    printf("→ Top of queue is still: Flight A%d\n", top.flight_id);
    printf("→ Result: %s\n", top.flight_id == 601 ? "✓ PASS" : "✗ FAIL");
}

void test7_empty_queue(void) {
    MinHeap heap;
    initHeap(&heap);

    printTestHeader(7, "Empty priority queue handling");
    printf("Attempting operations on empty heap.\n\n");

    printf("isEmpty(): %s\n", isEmpty(&heap) ? "true" : "false");
    printf("getHeapSize(): %d\n", getHeapSize(&heap));

    Plane p = extractMin(&heap);
    printf("extractMin() on empty: flight_id = %d (expected -1)\n", p.flight_id);

    Plane pk = peekMin(&heap);
    printf("peekMin() on empty: flight_id = %d (expected -1)\n", pk.flight_id);

    printf("→ Result: %s\n",
           (p.flight_id == -1 && pk.flight_id == -1) ? "✓ PASS" : "✗ FAIL");
}

void test8_max_capacity(void) {
    MinHeap heap;
    initHeap(&heap);

    printTestHeader(8, "Maximum heap capacity");
    printf("Inserting %d planes (max capacity).\n\n", MAX_HEAP_SIZE);

    /* Fill the heap to capacity */
    for (int i = 0; i < MAX_HEAP_SIZE; i++) {
        int result = insertPlane(&heap, 800 + i, 50 + (i % 50), 0, i + 1);
        if (result != 0) {
            printf("[UNEXPECTED] Failed to insert plane %d\n", 800 + i);
        }
    }
    printf("Heap size after filling: %d\n", getHeapSize(&heap));

    /* Try to insert one more (should fail) */
    int overflow = insertPlane(&heap, 999, 10, 1, MAX_HEAP_SIZE + 1);
    printf("Insert beyond capacity: %s\n", overflow == -1 ? "Correctly rejected" : "ERROR!");

    printf("→ Result: %s\n",
           (getHeapSize(&heap) == MAX_HEAP_SIZE && overflow == -1) ? "✓ PASS" : "✗ FAIL");
}

/* ==================== Complex Scenario ==================== */

void complexScenario(void) {
    MinHeap heap;
    initHeap(&heap);

    printf("┌──────────────────────────────────────────────┐\n");
    printf("│ COMPLEX SCENARIO: Full Airport Simulation    │\n");
    printf("└──────────────────────────────────────────────┘\n\n");

    /* Phase 1: Initial arrivals */
    printf("--- Phase 1: Planes arriving ---\n");
    insertPlane(&heap, 901, 70, 0, 1);  /* Normal, 70% */
    insertPlane(&heap, 902, 45, 0, 2);  /* Normal, 45% */
    insertPlane(&heap, 903, 85, 1, 3);  /* EMERGENCY, 85% */
    insertPlane(&heap, 904, 30, 0, 4);  /* Normal, 30% */
    insertPlane(&heap, 905, 15, 0, 5);  /* Normal, 15% - very low! */
    displayHeap(&heap);

    /* Phase 2: Correct landing */
    printf("--- Phase 2: Player lands correct plane ---\n");
    Plane top = peekMin(&heap);
    printf("Highest priority: Flight A%d (%s, %d%%)\n",
           top.flight_id, top.is_emergency ? "EMERGENCY" : "Normal", top.fuel_level);

    Plane landed = extractMin(&heap);
    printf("✓ Correct! Flight A%d landed safely.\n", landed.flight_id);
    displayHeap(&heap);

    /* Phase 3: Fuel decreases */
    printf("--- Phase 3: Fuel decreasing ---\n");
    updateFuel(&heap, 901, 50);
    updateFuel(&heap, 902, 25);
    updateFuel(&heap, 904, 10);
    printf("After fuel decreases:\n");
    displayHeap(&heap);

    /* Phase 4: New emergency arrives */
    printf("--- Phase 4: New emergency arrival ---\n");
    insertPlane(&heap, 906, 60, 1, 6);
    displayHeap(&heap);

    /* Phase 5: Extract all in priority order */
    printf("--- Phase 5: Landing order ---\n");
    int order = 1;
    while (!isEmpty(&heap)) {
        Plane p = extractMin(&heap);
        printf("  %d. Flight A%d | Fuel: %3d%% | %s\n",
               order++, p.flight_id, p.fuel_level,
               p.is_emergency ? "EMERGENCY" : "Normal");
    }
    printf("\nAll planes landed successfully!\n");
}

/* ==================== Main Entry Point ==================== */

int main(void) {
    printf("\n");
    printf("╔══════════════════════════════════════════════╗\n");
    printf("║                                              ║\n");
    printf("║   ✈  AIRPORT RUNWAY - DSA Demonstration  ✈   ║\n");
    printf("║                                              ║\n");
    printf("║   Priority Queue using Binary Min-Heap       ║\n");
    printf("║   Data Structures & Algorithms Project       ║\n");
    printf("║                                              ║\n");
    printf("╚══════════════════════════════════════════════╝\n");

    printSeparator();

    /* Run all test cases */
    test1_emergency_vs_normal();
    printSeparator();

    test2_low_vs_high_fuel();
    printSeparator();

    test3_two_emergencies();
    printSeparator();

    test4_equal_fuel_fifo();
    printSeparator();

    test5_zero_fuel_crash();
    printSeparator();

    test6_wrong_selection();
    printSeparator();

    test7_empty_queue();
    printSeparator();

    test8_max_capacity();
    printSeparator();

    /* Complex scenario */
    complexScenario();
    printSeparator();

    printf("╔══════════════════════════════════════════════╗\n");
    printf("║   All tests completed!                       ║\n");
    printf("║   Review results above for PASS/FAIL.        ║\n");
    printf("╚══════════════════════════════════════════════╝\n\n");

    return 0;
}
