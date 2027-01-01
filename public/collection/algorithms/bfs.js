/**
 * Breadth first search on a graph; works for both directed and undirected graphs.
 * In a directed graph, some nodes may be unreachable from the start node.
 */
// Queue of nodes to visit
let queue = [];
// Number of steps taken
let time = 0;

description(
    "Breadthfirst search determines the number of hops from a given start node to every other node.\n"
    + "The number of hops is also the degree of separation.\n"
    + "When a node is visited, all of its unvisited neighbors are added to a queue\n"
    + "and their number of hops is one more than that of the node.\n"
    + "Nodes are visited in order of appearance in the queue."
)

// Adds a node to the queue
function queueNode(node, weight) {
    queue.push(node);
    step(() => {
        announce(`Queueing node ${node}, queue is ${queue.length > 0 ? queue : "empty"}.`
            + ` Node ${node} is ${weight} ${weight !== 1 ? "hops" : "hop"} from the start.`)
        highlight(node);
        setWeight(node, weight);
        label(node, "#" + time++);
    })
    print(`Queued node '${node}'`);
}

let unvisited = new Set(getNodes())

step(() => { // Initialize with start node
    clearNodeMarks();
    clearNodeHighlights();
    clearNodeLabels();
    clearNodeWeights();
    clearEdgeWeights();
    clearEdgeHighlights();
    clearEdgeColors();

    const start = promptNode("Enter start node:");
    queueNode(start, 0);
});

while ( queue.length > 0 ) {
    const current = queue.shift();
    step(() => { // Visit node
        announce(`visiting node ${current}, queue is ${queue.length > 0 ? queue : "empty"}.`)
        mark(current);
        speak("Use shift-g to enter exploration mode and follow predecessors to trace path back to start")
    });
    unvisited.delete(current)
    
    for ( const edge of outgoing(current) ) {
        const next = other(current, edge);
        announce(`considering edge from ${current} to ${next}`)
        display(`color of edge is ${color(edge)} and has color is ${hasColor(edge)}`)
        if ( ! hasColor(edge) ) { // never seen this edge, only relevant for undirected
            if ( highlighted(next) ) { // already visited node
                step(() => {
                    color(edge, "red");
                    announce(`node ${next} has already been seen`)
                })
            }
            else { // have not visited node
                step(() => {
                    speak(`node ${next} has not been visited`)
                    queueNode(next, weight(current) + 1);
                    color(edge, "blue");
                    highlight(edge)
                    setAttribute(next, "predecessor", current)
                })
            }
        }
        else if ( marked(next) ) {
            announce(`node ${next} was already visited`)
        }
    }
}
announce("Algorithm finished: all nodes reachable from start have been visited")
if ( unvisited.size > 0 ) {
    announce("There are unvisited nodes " + unvisited)
}
