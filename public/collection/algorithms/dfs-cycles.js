/**
 * Depth first search: works for both undirected and directed graphs.
 */

// time at which each node is discovered
let discoveryTimes = {};
// time at which each node has finished being explored
let finishTimes = {};
// Number of steps taken
let time = 1;

description(
    "Depthfirst search explores a graph, traversing each path as far as possible without repetition.\n"
    + "When a dead end is reached, depth-first search backtracks until it finds an alternate path.\n"
    + "Time stamps for the start and end of each node visit are indicated in node labels\n"
    + " and are used to determine the type of each edge.\n"
    + "Depthfirst search has many applications: the simplest of these is finding cycles in a graph.\n"
    + "If the graph is directed, the cycle must follow edge directions."
)

/**
 * @returns a list of nodes on the cycle starting and ending at the back_edge_source.
 * back_edge_source,back_edge_target is a back edge
 * the cycle consists of tree edges from back_edge_source to back_edge_target,
 *  reversed, i.e., traced toward the tree root
 * followed by the back edge
 */
function trace_cycle(back_edge_source, back_edge_target) {
    let current = back_edge_source
    let cycle = []
    while ( current !== back_edge_target ) {
        cycle.push(current)
        current = getAttribute(current, "tree_parent")
    }
    cycle.push(back_edge_target)
    cycle.push(back_edge_source)
    return cycle
}

step(() => {
    clearNodeMarks();
    clearNodeHighlights();
    clearNodeLabels();
    clearNodeWeights();
    clearEdgeHighlights();
    clearEdgeColors();
    clearEdgeLabels();
    hideAllEdgeWeights();
})

// let user choose another starting node if there are remaining unreachable nodes
let unvisited = new Set(getNodes());
while ( unvisited.size > 0 ) {
    const start = promptNodeFrom("Enter start node:", unvisited);
    visit(start);
}

function visit(node) {
    unvisited.delete(node);
    step(() => {
        announce(`Visit ${node}; discovery time = ${time}`);
        discoveryTimes[node] = time++;
        mark(node);
        label(node, discoveryTimes[node]);
    });

    for ( const edge of outgoing(node) ) {
        if ( hasColor(edge) ) continue; // seen this edge from the other end (undirected)
            const nextNode = other(node, edge);
            announce(`Considering edge from ${node} to ${nextNode}`)
            if ( hasLabel(edge) ) {
                announce(`Edge between ${node} and ${nextNode} has already been seen`)
                continue;
            }

        step(() => {
            if ( ! marked(nextNode) ) { // not yet visited
                highlight(edge);
                color(edge, "blue");
                // can't use "parent" - Cytoscape adds an edge if you do
                setAttribute(nextNode, "tree_parent", node)
                highlight(nextNode);
                announce(`Node ${nextNode} has not been visited`)
            } else if ( finishTimes[nextNode] == null ) { // ancestor
                label(edge, "B");
                color(edge, "red");
                announce(`${nextNode} is an ancestor of ${node}; this is a back edge; the graph has a cycle`)
                speak("The cycle is " + trace_cycle(node, nextNode))
            } else if ( finishTimes[nextNode] > discoveryTimes[node] ) { // descendant
                label(edge, "F");
                color(edge, "green");
                speak(`visit to ${nextNode} was later than visit to ${node}`);
                announce(`${nextNode} is a descendant of ${node}; this is a forward edge`)
            } else {
                label(edge, "C");
                color(edge, "orange");
                speak(`visit to ${nextNode} was completed earlier than that to ${node}`);
                announce(`${nextNode} is in a previously visited branch of the tree; this is a cross edge`)
            }
        });
        // keep the recursive call outside of the step
        if ( ! marked(nextNode) ) { // not yet visited
            visit(nextNode);
            announce(`backtracking from node ${nextNode} to resume visit to ${node}`);
        }
    }

    announce(`done with recursive visit to ${node}, finish time = ${time}`);
    finishTimes[node] = time++;
    label(node, discoveryTimes[node] + "/" + finishTimes[node]);
}
