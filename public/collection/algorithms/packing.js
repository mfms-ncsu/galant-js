/**
 * A greedy heuristic for packing.
 * A packing is a partition of vertices into sets consisting of a vertex and its neighbors.
 * Greedy means that lowest degree vertices are packed first (degree is updated dynamically).
 */
let nodePQ = {}             // priority queue of nodes, key is node, value is weight
let packing = new Set()       // set of nodes in the vertex cover

/**
 * @todo implement priority queue and functions such as degree() inside Galant; look in Thread.js 
 */

function degree(node) {
    let deg = 0
    for ( const edge of outgoing(node) ) {
        deg += 1
    }
    return deg
}

/**
 * @todo implement this in Galant
 */
function showAllNodes() {
    for ( const node of getNodes() ) {
        showNode(node)
    }
}

/**
 * Needed to check if queue is empty - must be a better way
 */
function PQsize() {
    return Object.keys(nodePQ).length
}

/**
 * uses a linear search of the queue
 * @return node with minimum weight, so lowest degree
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

function queueAllNodes() {
    step(() => {
        for ( const node of getNodes() ) {
            setWeight(node, degree(node))
            nodePQ[node] = degree(node)
        }
    })
}

step(() => {
    clearNodeMarks();
    clearNodeWeights();
    clearEdgeColors();
    hideAllEdgeWeights();
    //hideAllEdgeLabels(); needs to be added in Thread.js
})
announce("queueing nodes")

queueAllNodes()

let packing_size = 0

while ( PQsize() > 0 ) {
    const next_node = removeMin()
    step(() => {
        highlight(next_node)
        hideNodeWeight(next_node)
        announce("adding node " + next_node)
        color(next_node, "yellow")
        setShape(next_node, "star")
    })
    step(() => {
        for ( const edge of outgoing(next_node) ) {
            color(edge, "green")
            setEdgeWidth(edge, 5)
            const neighbor = other(next_node, edge)
            hideNodeWeight(neighbor)
            color(neighbor, "green")
            delete nodePQ[neighbor]
            for ( const cousin_edge of outgoing(neighbor) ) {
                const cousin = other(neighbor, cousin_edge)
                if ( cousin !== next_node ) {
                    color(cousin_edge, "yellow")
                }
                // cousins cannot be used as central nodes of a hyperedge
                // for the remainder of the packing
                hideNodeWeight(cousin)
                if ( nodePQ[cousin] ) {
                    color(cousin, "red")
                    delete nodePQ[cousin]
                }
            }
        }
    })
    // put next_node into packing
    packing.add(next_node)
    packing_size += 1
    announce("packing size = " + packing_size)
} // while nodePQ not empty
announce("Done: all nodes have been packed into edge-disjoint sets, packing size = " + packing_size)
