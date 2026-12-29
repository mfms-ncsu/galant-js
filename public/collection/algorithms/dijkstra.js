/**
 * An implementation of Dijkstra's algorithm.
 * Finds the shortest path from a given start node to every other node.
 * Edge weights represent distances between nodes.
 */

const START_COLOR = "cyan"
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

let predecessorEdge = {}    // edge currently leading to shortest path
let nodePQ = {}             // priority queue of nodes, key is node, value is weight
let inTree = {}             // true if a node is in the shortest paths tree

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
 * @return the average weight of the edges, ignoring edges with no weight,
 * and those with non-positive weight.
 * if there are no edges with positive weight, returns 1
 */
function averageWeight() {
    let totalWeight = 0;
    let count = 0;
    for ( const edge of getEdges() ) {
        if ( hasWeight(edge) && weight(edge) > 0 ) {
            totalWeight += weight(edge);
            count++;
        }
    }
    return count > 0 ? totalWeight / count : 1;
}

description("Dijkstra’s algorithm finds the shortest path from a start node to every other node in the network."
 + "\nEach iteration visits a node that has the shortest known path from the start and considers its unvisited neighbors."
 + "\nIf an edge to a neighbor yields a shorter path than the currently known one, the algorithm updates the length of the path to the neighbor."
 + "\nThe weight of a node is the current length of the path from the start node to it."
 + "\nIn the beginning all nodes have weight infinity, except for the start, which has weight zero."
 + "\nIn exploration mode, the shortest path can be traced back to the start using predecessors."
)

step(() => {
    clearNodeMarks();
    hideAllNodeWeights();
    clearNodeColors();
    clearNodeShapes();

    clearEdgeColors();
    clearEdgeHighlights();

    for ( const edge of getEdges() ) {
        if ( ! hasWeight(edge) ) {
            const weight = averageWeight()
            display(`*** edge ${edge} has no weight, setting to average weight ${weight} ***`)
            setWeight(edge, weight)
        }
    }
    hideAllNodeWeights()    
    for ( const node of getNodes() ) {
        nodePQ[node] = Infinity
        setWeight(node, Infinity)
    }
})

let start_node = promptNode("Enter starting node:", " is not a valid node");
step(() => {
    setWeight(start_node, 0)
    showWeight(start_node)
    color(start_node, START_COLOR)
    speak(`start node is ${start_node}`)
})
nodePQ[start_node] = 0

while ( PQsize() > 0 ) {
    const current_node = removeMin()
    if ( current_node === null ) {
        announce("There are unreachable nodes: " + Object.keys(nodePQ))
        break
    }
    step(() => {
        announce(`node ${current_node} is closest to the start, distance is ${weight(current_node)}`)
    })
    inTree[current_node] = true
    print(current_node)
    step(() => {
        if ( current_node != start_node ) {
            color(current_node, VISIT_COLOR);
            setShape(current_node, "star")
            if ( predecessorEdge[current_node] ) {
                color(predecessorEdge[current_node], TREE_COLOR)
                highlight(predecessorEdge[current_node])
                announce(`node ${current_node} added
                     with predecessor ${other(current_node, predecessorEdge[current_node])}`)
                speak("Type shift-G and follow predecessors to trace path back to start node.")
            }
        }
    })

    const current_dist = weight(current_node)
    for ( const edge of outgoing(current_node) ) {
        const next_node = other(current_node, edge)
        if ( inTree[next_node ] ) continue
        const next_dist = current_dist + weight(edge)
        step(() => {
            showWeight(next_node)
            color(edge, EXPLORE_COLOR)
            speak(`considering edge to node ${next_node}`)
        })
        if ( next_dist < weight(next_node) ) {
            step(() => {
                highlight(edge)
                if ( predecessorEdge[next_node] ) {
                    color(predecessorEdge[next_node], FORMER_COLOR)
                    color(edge, NEW_COLOR)
                    announce(`Edge from ${source(edge)} to ${target(edge)} updates distance for ${next_node} to ${next_dist}`)
                }
                else {
                    announce(`Encountered ${next_node} for the first time, distance is ${next_dist}`)
                    color(edge, FIRST_ENCOUNTER_COLOR)
                }
                predecessorEdge[next_node] = edge
                setAttribute(next_node, "predecessor", current_node)
                setWeight(next_node, next_dist)
                nodePQ[next_node] = next_dist
            })
        }
        else {
            speak(`edge does not yield a shorter path to node ${next_node}`)
            uncolor(edge)
        }
    }
}
announce("Algorithm finished: all reachable nodes have been visited")
