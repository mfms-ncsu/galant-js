/**
 * animation of Kruskal's minimum spanning tree algorithm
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
    if ( node != parent[node] ) {
        parent[node] = findSet(parent[node])
    }
    print(`<- findSet, node = ${node}, parent = ${parent[node]}`)
    return parent[node]
}

/**
 * Invariants
 * 1. node_1 and node_2 are roots of their trees
 * 2. next[node_i] is a leaf in the tree rooted at node_i
 * After linking:
 *  node_1 -> node_2 and next[node_2] -> next[node_1]
 * To find all nodes of a set, follow next pointers
 *  if current pointer is null, follow parent pointers until parent == parent
 *   then continue with next pointers
 *  stop when initial node is encountered
 */
function link(node_1, node_2) {
    print(`-> link ${node_1} ${node_2}`)
    parent[node_1] = node_2
    leaf_1 = next[node_1]
    leaf_2 = next[node_2]
    next[leaf_2] = leaf_1
    print(`<- link ${node_1} ${node_2} ${parent[node_1]}`)
}

function union(node_1, node_2) {
    link(findSet(node_1), findSet(node_2))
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
            // setWeight(edge, euclidian(edge));
            display(`edge ${edge} has no weight, setting to 1`)
            setWeight(edge, 1)
        }
    }
})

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
        speak(`considering edge between ${s} and ${t}`)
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
        }
        setShape(s, "ellipse")
        setShape(t, "ellipse")
        color(s, "white")
        color(t, "white")
    })
    if ( numForestEdges == numNodes - 1 ) break
}
announce(`All nodes are connected, total weight = ${totalWeight}`)
