/**
 * An animation of Kruskal's greedy minimum spanning tree algorithm.
 * Finds a minimum cost network that connects all nodes of a graph.
 */

let parent = {}     // parent pointers for disjoint set structure
let next = {}       // next node in a chain that can be used to find all nodes in a set

function initDisjointSets() {
    for ( const node of getNodes() ) {
        parent[node] = node
        next[node] = node
    }
}

function findSet(node) {
    print(`-> findSet, node = ${node}, parent = ${parent[node]}`)
    if ( parent[node] === node ) return node;
    parent[node] = findSet(parent[node])
    print(`<- findSet, node = ${node}, parent = ${parent[node]}`)
    return parent[node]
}

/**
 * Invariants
 * 1. node_1 and node_2 are roots of their trees
 * 2. the next pointers describe a cycle that includes all nodes of the current tree
 * After linking:
 *  node_1 -> node_2, next[node_2] -> next[node_1] and next[node_1] -> (old next[node_2])
 */
function link(node_1, node_2) {
    print(`-> link ${node_1} ${node_2}`)
    let leaf_1 = next[node_1]
    let leaf_2 = next[node_2]
    next[node_2] = leaf_1
    next[node_1] = leaf_2
    parent[node_1] = node_2
    print(`<- link ${parent[node_1]} ${parent[node_2]} ${leaf_1} ${leaf_2} ${next[node_1]} ${next[node_2]}`)
}

function union(node_1, node_2) {
    link(findSet(node_1), findSet(node_2))
}

/**
 * @return a list of all nodes currently in the same component as the_node
 */
function list_all(the_node) {
    let component_list = []
    let current = the_node
    // exit the loop when we get back to start using break
    while ( true ) {
        print(`top of loop, current = ${current}`)
        component_list.push(current)
        current = next[current]
        if ( current === the_node ) break
    }
    return component_list
}

/**
 * @returns the Euclidean distance, rounded to the nearest integer
 */
function distance(node1, node2) {
    const x1 = getX(node1)
    const x2 = getX(node2)
    const y1 = getY(node1)
    const y2 = getY(node2)
    const xdiff = x1 - x2
    const ydiff = y1 - y2
    return Math.round(Math.sqrt(xdiff * xdiff + ydiff * ydiff))
}

description(
    "Kruskal's algorithm finds a minimum cost network that connects all nodes of the graph.\n"
    + "It is greedy in the sense that it always chooses the lowest cost edge among those not yet considered.\n"
    + "The algorithm also keeps track of which sets of nodes are already connected to each other.\n"
    + "If the endpoints of an edge under consideration are already connected, the edge is not chosen."
)

step(() => {
    clearNodeMarks();
    clearNodeWeights();
    clearEdgeColors();

    for ( const edge of getEdges() ) {
        if ( ! hasWeight(edge) ) {
            const assignedWeight = setWeight(edge, distance(source(edge), target(edge)))
            display(`edge ${edge} has no weight, setting to ${assignedWeight}`)
            setWeight(edge, assignedWeight)
        }
    }
})

/**
 * comparison function used to sort edges by weight
 */
function byWeight(edge_1, edge_2) {
    return weight(edge_1) - weight(edge_2)
}

initDisjointSets()
let edgeList = getEdges()
edgeList.sort(byWeight)
let totalWeight = 0
let numForestEdges = 0
const numNodes = getNodes().length

for ( const edge of edgeList ) {
    const s = source(edge)
    const t = target(edge)
    step(() => {
        speak(`considering edge of weight ${weight(edge)} between ${s} and ${t}`)
        color(edge, "red")
        setShape(s, "star")
        setShape(t, "star")
        color(s, "yellow")
        color(t, "yellow")
    })
    step(() => {
        if ( findSet(s) == findSet(t) ) {
            color(edge, "yellow")
            hideEdgeWeight(edge)
            announce(`nodes ${s} and ${t} are already connected`)
        }
        else {
            color(edge, "blue")
            highlight(edge)
            totalWeight += weight(edge)
            numForestEdges++
            union(s, t)
            speak(`edge between ${s} and ${t} added.`)
            announce(`current network has weight ${totalWeight}`)
            speak("nodes " + list_all(s) + " are now connected")
        }
        setShape(s, "ellipse")
        setShape(t, "ellipse")
        color(s, "white")
        color(t, "white")
    })
    if ( numForestEdges == numNodes - 1 ) break
}
announce(`All nodes are connected, total weight = ${totalWeight}`)
