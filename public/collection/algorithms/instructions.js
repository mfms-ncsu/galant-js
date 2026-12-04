/**
This is a simple guide illustrating some common API calls used in algorithm animation programs.
Programs are written in JavaScript. You can usually implement an algorithm in JavaScript
and add animation effects using API calls.
For more details, see the examples and the User Guide at
https://docs.google.com/document/d/1FEi-RJ97UxsDuxHQrGmyOUanNWrWdq84NKicSdswGDY
 */

const nodes = getNodes();
if (nodes.length === 0) {
    description("This example needs a graph with at least one node. Load a graph to begin.");
} else {
    const node = nodes.find(id => outgoing(id).length > 0) || nodes[0];
    const roads = outgoing(node);
    description(`Explore the graph starting at node ${node}. Watch the starting node change into a green star.`);
    display(`Starting point: node ${node}`);

    if (roads.length > 0) {
        speak(`Watch the roads that leave node ${node}. Each neighbor turns blue as its road is highlighted.`);
        setWeight(roads[0], 5);
    } else {
        speak(`Node ${node} has no outgoing roads. Watch its color and shape change.`);
    }

    color(node, "yellow");
    label(node, "A");
    for (const edge of roads) {
        highlight(edge);
        color(other(node, edge), "blue");
    }

    step(() => {
        color(node, "green");
        setShape(node, "star");
        announce(`Node ${node} is now a green star.`);
    });
    hideAllNodeWeights();
}
