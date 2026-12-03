# DFA Minimization Simulator

An interactive, browser-based educational tool for minimizing deterministic finite automata (DFAs).

## Features
- Define states, alphabet, initial state, final states, and transitions.
- Validate the DFA transition function.
- Remove unreachable states.
- Minimize with iterative partition refinement.
- Display equivalence groups and refinement rounds.
- Compare original and minimized DFA transition tables.
- Test strings on both automata and compare acceptance.
- Includes a preloaded example DFA.

## Run locally
No installation or backend is required. Download or clone this repository and open **index.html** in a modern browser.

## Technologies
HTML5, CSS3, and vanilla JavaScript.

## Algorithm
1. Traverse from the initial state and remove unreachable states.
2. Partition reachable states into final and non-final groups.
3. Repeatedly split groups whose states transition into different groups for any alphabet symbol.
4. Stop when the partition is stable.
5. Construct the quotient DFA using the stable equivalence classes.

The minimized DFA accepts the same language as the input DFA.
