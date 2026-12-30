/**
 * Uses Euclidian distances to find the shortest path from a given start node to a given destination.
 */

// color of start node
const START_COLOR = "cyan"
// color of destination node
const END_COLOR = "magenta"
// VISIT_COLOR is color of a node when visited
// TREE_COLOR is color of its predecessor edge, which becomes part of shortest-paths tree
const VISIT_COLOR = "yellow"
const TREE_COLOR = "blue"
// color used for an edge to a neighbor that may or may not be used to update the shortest path
const EXPLORE_COLOR = "violet"
// colors used when the known shortest distance is updated:
//  FORMER_COLOR is color of predecessor edge before the update
//  NEW_COLOR is color after the update
const FORMER_COLOR = "yellow"
const NEW_COLOR = "green"
// color of edge leading to node encountered for the first time
const FIRST_ENCOUNTER_COLOR = "red"

description(
    "The shortest path algorithm, sometimes called A-star search, finds the shortest path from a start node to a given destination."
 + "\nThe weight of a node, an estimate of the total length of that path is the sum of"
 + "\n  the length of a known shortest path from the start node to the node"
 + "\n  and the distance as the crow flies to the destination."
 + "\nEach iteration visits a node that has least weight and considers its unvisited neighbors."
 + "\nIf an edge to a neighbor yields a lesser weight than the currently known one, the algorithm updates the weight of the neighbor."
 + "\nIn exploration mode, the shortest path can be traced back to the start using predecessor edges."
)

let nodePQ = {}             // priority queue of nodes, key is node, value is weight

/**
 * Needed to check if queue is empty - must be a better way
 */
function PQsize() {
    return Object.keys(nodePQ).length
}

/**
 * uses a linear search of the queue
 * @returns node with minimum weight
 */
function removeMin() {
    let min_weight = Infinity
    let min_node = null
    for ( const node in nodePQ ) {
        const weight = nodePQ[node]
        if ( weight < min_weight ) {
            min_weight = weight
            min_node = node
        }
    }
    delete nodePQ[min_node]
    return min_node
}

/**
 * to avoid speaking a long sequence of digits, round to nearest 1/10
 */
function round(number) {
    return Math.round(number * 10) / 10
}

/**
 * @returns the Euclidean distance, rounded to the nearest 1/10
 */
function distance(node1, node2) {
    const x1 = getX(node1)
    const x2 = getX(node2)
    const y1 = getY(node1)
    const y2 = getY(node2)
    const xdiff = x1 - x2
    const ydiff = y1 - y2
    return round(Math.sqrt(xdiff * xdiff + ydiff * ydiff))
}

step(() => {
    setDirected(false);
    clearNodeMarks();
    hideAllNodeWeights();
    clearNodeColors();
    clearNodeShapes();

    clearEdgeColors();
    clearEdgeHighlights();

    for ( const edge of getEdges() ) {
        setWeight(edge, distance(source(edge), target(edge)))
        showEdgeWeight(edge)
    }

    for ( const node of getNodes() ) {
        nodePQ[node] = Infinity
        setWeight(node, Infinity)
    }
})

const start = promptNode("Enter starting node:", " is an invalid node");
step(() => {
    speak(`Start node is ${start}`)
    color(start, START_COLOR)
})
const destination = promptNode("Enter destination node:", " is an invalid node");
step(() => {
    speak(`destination is ${destination}`)
    color(destination, END_COLOR)
    for ( const node of getNodes() ) {
        setAttribute(node, "destination_distance", distance(node, destination))
    }
    setWeight(start, getAttribute(start, "destination_distance"))
    speak(`Distance from start to destination is ${weight(start)}`)
    showWeight(start)
})

nodePQ[start] = getAttribute(start, "destination_distance")

let destination_reached = false
while ( PQsize() > 0 ) {
    const current_node = removeMin()
    if ( current_node === null ) {
        announce("There are unreachable nodes: " + Object.keys(nodePQ))
        break
    }
    step(() => {
        setAttribute(current_node, "tree_node", true)
        if ( current_node != start ) {
            color(current_node, VISIT_COLOR);
            const predecessor_edge = getAttribute(current_node, "predecessor_edge")
            color(predecessor_edge, TREE_COLOR)
            highlight(predecessor_edge)
            announce(`node ${current_node} added
                     with predecessor ${other(current_node, predecessor_edge)}`)
            speak("Hit Shift-G and follow predecessor edges to trace path back to start.")
        }
        setShape(current_node, "star")
    })
    if ( current_node == destination ) {
        announce(`destination ${current_node} reached`)
        destination_reached = true
        break
    }

    for ( const edge of outgoing(current_node) ) {
        const next_node = other(current_node, edge)
        if ( getAttribute(next_node, "tree_node") ) continue

        const predecessor_edge = getAttribute(next_node, "predecessor_edge")
        step(() => {
            showWeight(next_node)
            // need to round because of addition/subtraction inaccuracy
            const new_weight = round(weight(current_node) + weight(edge)
             + getAttribute(start, "destination_distance") - getAttribute(start, "destination_distance"))
            color(edge, EXPLORE_COLOR)
            if ( new_weight < weight(next_node) ) {
                if ( predecessor_edge ) {
                    color(predecessor_edge, FORMER_COLOR)
                    unhighlight(predecessor_edge)
                    color(edge, NEW_COLOR)
                    announce(`Edge from ${source(edge)} to ${target(edge)} updates weight for ${next_node} to ${new_weight}`)
                }
                else {
                    announce(`node ${next_node} seen for the first time`)
                    color(edge, FIRST_ENCOUNTER_COLOR)
                }
                setAttribute(next_node, "predecessor_edge", edge)
                setWeight(next_node, new_weight)
                highlight(edge)
                speak(`Weight of node ${next_node} is now ${new_weight}`)
                nodePQ[next_node] = new_weight
            }
            else {
                announce(`edge from node ${current_node} to ${next_node} does not yield a shorter path`)
                uncolor(edge)
                unhighlight(edge)
            }
        })
    }
}
if ( ! destination_reached ) {
    announce("All reachable nodes have been visited, but destination has not been found")
}