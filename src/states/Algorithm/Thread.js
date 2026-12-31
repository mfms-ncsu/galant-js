import GraphInterface from 'interfaces/GraphInterface/GraphInterface';
import FileParser from 'interfaces/FileParser/FileParser';
import ChangeManager from 'states/ChangeManager/ChangeManager';
import LayeredGraphInterface from 'interfaces/GraphInterface/LayeredGraphInterface';
import TreeInterface from 'interfaces/GraphInterface/TreeInterface';

/**
 * Execution environment for algorithms. This file provides all necessary functions
 * and controls the flow of the algorithm to stop itself after each step.
 * 
 * @author Henry Morris
 * @author Krisjian Smith
 */

/**
 * Used to inform the thread when to run and storing prompt results to be accessed in
 * the thread.
 * If sharedArray[0] is 0, that means the Thread should wait. Once it is changed, the 
 * Thread wakes up from Atomics.notify() in AlgorithmInterface.
 */
let sharedArray;

/**
 * An integer array that holds status flags for the thread. If flags[0]
 * is 1, then debug mode is active, and step() functions should be
 * ignored.
 */
let flags;

/** 
 * A counter to record how many steps deep we are. This is necessary to
 * allow for recursive steps.
 */
let stepDepth = 0;

/**
 * This thread's copy of the graph and its change manager.
 */
let graph;
let changeManager = new ChangeManager();

/**
 * This function uses Atomics to cause the algorithm to wait for user input before continuing
 */
function wait() {
    // Store a 0 in the sharedArray buffer to indicate that the thread should wait.
    Atomics.store(sharedArray, 0, 0);

    // Wait until the sharedArray buffer's first element is not 0, i.e., the thread is notified by the algorithm interface.
    Atomics.wait(sharedArray, 0, 0);
}

/**
 * Waits, but only if the algorithm is not in a step and stepDepth is 0,
 * indicating all recursive calls have returned.
 */
function waitIfNeeded() {
    // Wait if we are not in a step
    if (stepDepth === 0) {
        wait();
    }
}

/**
 * Tells the thread to wait after running a step.
 */
function step(code = null) {

    // If there is no code in this step, an error must have happened
    if (code === null || code === undefined) {
        throw new Error("Invalid code in step. Code cannot be null or undefined.");
    }

    // Tell the ChangeManager to start recording our changes, but only
    // if we are not in debug mode
    if (flags[0] === 0) {

        // Are we the lowest level of step? If so, start and end the
        // recording. If not, we shouldn't start a recording, because
        // only the lowest level should be recording.
        let lowestLayer = stepDepth === 0;

        // Start recording, so that a single change record is made
        if (lowestLayer) {
            postMessage({ action: "startRecording" });
        }

        // Increment the stepDepth counter so that we know when to end
        // our step
        stepDepth++;

        // Execute the code in this step
        code();

        // End the recording of the steps
        if (lowestLayer) {
            postMessage({ action: "endRecording" });
        }

        // Decrement the stepDepth counter and wait if the
        // step is finished

        stepDepth--;
        waitIfNeeded();
    }
    else {

        // If we are in debug mode, then just execute the code as if
        // there is no step
        code();
    }
}

/**************************************************************/
/**************** Start of helper methods *********************/
/**************************************************************/

/**
 * Sets a new attribute value for a given graph element.
 * @param {String} id Id of the graph element to modify
 * @param {String} name Name of the attribute
 * @param {Object} value Value of the attribute
 */
function setAttribute(id, name, value) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }

    if (id === null) {
        console.error("id is null! name: " + name + ", value: " + value);
    }
    if (id.includes(",")) {
        // Handle edge attribute
        let split = id.split(",");
        let source = split[0], target = split[1];
        [graph, changeManager] = GraphInterface.setEdgeAttribute(graph, changeManager, source, target, name, value);
        postMessage({ action: "setEdgeAttribute", source: source, target: target, name: name, value: value });

    } else {
        // Handle node attribute
        [graph, changeManager] = GraphInterface.setNodeAttribute(graph, changeManager, id, name, value);
        postMessage({ action: "setNodeAttribute", nodeId: id, name: name, value: value });
        postMessage({ action: "gskNodeSelected", nodeId : id });
    }
    waitIfNeeded();
}

/**
 * Sets a new attribute for the given class of graph element.
 * @param {String} type Either nodes or edges
 * @param {String} name Attribute name
 * @param {Object} value Attribute value
 */
function setAttributeAll(type, name, value) {
    console.log("-> setAttributeAll:", type, name, value);
    if (stepDepth === 0) { postMessage({ action: "step" }) }

    if (type === "nodes") {
        [graph, changeManager] = GraphInterface.setNodeAttributeAll(graph, changeManager, name, value);
        postMessage({ action: "setNodeAttributeAll", name: name, value: value });

    } else {
        [graph, changeManager] = GraphInterface.setEdgeAttributeAll(graph, changeManager, name, value);
        postMessage({ action: "setEdgeAttributeAll", name: name, value: value });
    }
    waitIfNeeded();
}

/**
 * Gets the value of an attribute for a given graph element.
 * @param {String} id Id of the graph element
 * @param {String} name Name of the attribute
 */
function getAttribute(id, name) {
    if (id.includes(",")) {
        // Handle edge attribute
        let split = id.split(",");
        let source = split[0], target = split[1];
        return GraphInterface.getEdgeAttribute(graph, source, target, name);

    } else {
        // Handle node attribute
        return GraphInterface.getNodeAttribute(graph, id, name);
    }
}

/**************************************************************/
/****************** End of helper methods *********************/
/**************************************************************/



/**************************************************************/
/************* Start of algorithm methods *********************/
/**************************************************************/

/*
 * USER INTERFACE AND GRAPH SETTINGS
 */
/**
 * Shows text in the banner without speaking it.
 * @param {string} message Text to display.
 */
function display(message) {
    if (stepDepth === 0) {
        postMessage({ action: "step" });// Begin a step when called outside step()
    }

    [graph, changeManager] =
        GraphInterface.setBannerText(graph, changeManager, message);// Save the banner change in local history

    postMessage({ action: "setBannerText", text: message });// Ask the main window to update the banner
    waitIfNeeded();// Wait if execution needs to pause
}

/**
 * Speaks text without changing the banner.
 * The main window checks whether speech is enabled.
 * @todo call on the graph interface so that a change record is created and this can be redone
 * @param {string} message Text to speak.
 */
function speak(message) {
    if (stepDepth === 0) {
        postMessage({ action: "step" });// Begin a step when called outside step()
    }

    postMessage({ action: "speak", text: String(message) });// Ask the main window to speak without changing the banner
    waitIfNeeded();// Wait if execution needs to pause
}

/**
 * Shows text in the banner and speaks it when speech is enabled.
 * @param {string} message Text to display and speak.
 */
function announce(message) {
    if (stepDepth === 0) {
        postMessage({ action: "step" });// Begin a step when called outside step()
    }

    [graph, changeManager] =
        GraphInterface.setBannerText(graph, changeManager, message, true);// Mark this banner change for speech during replay

    postMessage({ action: "setBannerText", text: message, shouldSpeak: true });// Send the banner text and speech flag to the main window
    postMessage({ action: "speak", text: message });// Speak the message during its first execution
    waitIfNeeded(); // Wait if execution needs to pause
}

/**
 * Pauses for a graph introduction.
 * @author Henry Tavares
 */
function description(message) {
    postMessage({ action: "description", text: String(message) });
    wait();
}

function clearDisplay() {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = GraphInterface.clearBannerText(graph, changeManager);
    postMessage({ action: "clearBannerText" });
    waitIfNeeded();
}

function print(message) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    postMessage({ action: "print", message: "*** " + message });
}

function setDirected(isDirected) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    graph.isDirected = isDirected;
    postMessage({ action: "setDirected", isDirected: isDirected });
    waitIfNeeded();
}

function setWeightsInside(weightsInside) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    graph.weightsInside = weightsInside;
    console.log("-> setWeightsInside, flag =", weightsInside)
    postMessage({ action: "setWeightsInside", weightsInside: weightsInside });
    waitIfNeeded();
}

/*
 * LIST GETTERS
 */

function getNodes() {
    return GraphInterface.getNodeIds(graph);
}

function getNumberOfNodes() {
    return GraphInterface.getNumberOfNodes(graph);
}

function getEdges() {
    return GraphInterface.getEdgeIds(graph);
}

function getNumberOfEdges() {
    return GraphInterface.getNumberOfEdges(graph);
}

/*
 * SOURCE AND TARGET
 */

function source(edge) {
    return GraphInterface.getSource(graph, edge);
}

function target(edge) {
    return GraphInterface.getTarget(graph, edge);
}

function getEdgeBetween(source, target) {
    return GraphInterface.getEdgeIDBetween(graph, source, target);
}

function edgeExists(source, target) {
    return GraphInterface.edgeExists(graph, source, target)
}

function other(nodeId, edgeId) {
    return GraphInterface.getOppositeNode(graph, nodeId, edgeId);
}

/*
 * GRAPH EDITING
 */

function addNode(x, y) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    let newNode;
    [graph, changeManager, newNode] = GraphInterface.addNode(graph, changeManager, x, y);
    postMessage({ action: "addNode", x: x, y: y });
    waitIfNeeded();

    return newNode;
}

/**
 * Functions related to positions of nodes; shold probably moved to a separate section
 */

function getPosition(nodeId) {
    return GraphInterface.getNodePosition(graph, nodeId);
}

function getX(nodeId) {
    let pos = GraphInterface.getNodePosition(graph, nodeId);
    return pos ? pos.x : undefined;
}

function getY(nodeId) {
    let pos = GraphInterface.getNodePosition(graph, nodeId);
    return pos ? pos.y : undefined;
}

function setPosition(nodeId, x, y) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = GraphInterface.setNodePosition(graph, changeManager, nodeId, x, y);
    postMessage({ action: "setNodePosition", nodeId: nodeId, x: x, y: y });
    waitIfNeeded();
}

function addEdge(source, target) {
    if ( edgeExists(source, target) ) {
        throw new Error(`Error in addEdge: edge from ${source} to ${target} already exists`)
    }
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = GraphInterface.addEdge(graph, changeManager, source, target);
    postMessage({ action: "addEdge", source: source, target: target });
    waitIfNeeded();
}

function incrementPosition(nodeId, x, y) {
    let currPos = GraphInterface.getNodePosition(graph, nodeId);
    currPos && setPosition(nodeId, currPos.x + x, currPos.y + y);
}

function deleteNode(nodeId) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = GraphInterface.deleteNode(graph, changeManager, nodeId);
    postMessage({ action: "deleteNode", nodeId: nodeId });
    waitIfNeeded();
}

function deleteEdge(sourceId, targetId) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    console.log(`Thread: Deleting edge: source ${sourceId}, target ${targetId}`);
    [graph, changeManager] = GraphInterface.deleteEdge(graph, changeManager, sourceId, targetId);
    postMessage({ action: "deleteEdge", source: sourceId, target: targetId });
    waitIfNeeded();
}

/*
 * ADJACENCIES
 */

function incident(nodeId) {
    return GraphInterface.getIncidentEdges(graph, nodeId);
}

function incoming(nodeId) {
    return GraphInterface.getIncomingEdges(graph, nodeId);
}

function outgoing(nodeId) {
    return GraphInterface.getOutgoingEdges(graph, nodeId);
}

function adjacentNodes(nodeId) {
    return GraphInterface.getAdjacentNodes(graph, nodeId);
}

function incomingNodes(nodeId) {
    return GraphInterface.getIncomingNodes(graph, nodeId);
}

function outgoingNodes(nodeId) {
    return GraphInterface.getOutgoingNodes(graph, nodeId);
}

function degree(nodeId) {
    return GraphInterface.getIncidentEdges(graph, nodeId).length;
}

function inDegree(nodeId) {
    return GraphInterface.getIncomingEdges(graph, nodeId).length;
}

function outDegree(nodeId) {
    return GraphInterface.getOutgoingEdges(graph, nodeId).length;
}

function visibleNeighbors(node) {
    return GraphInterface.getAdjacentNodes(graph, node).filter((node) => GraphInterface.getNodeAttribute(graph, node, "hidden") !== true);
}


/*
 * MARKS
 */

function mark(nodeId) {
    setAttribute(nodeId, "marked", true);
}

function unmark(nodeId) {
    setAttribute(nodeId, "marked", false);
}

function marked(nodeId) {
    return getAttribute(nodeId, "marked");
}

function clearNodeMarks() {
    setAttributeAll("nodes", "marked", false);
}

/*
 * HIGHLIGHTS
 */

function highlight(id) {
    setAttribute(id, "highlighted", true);
}

function unhighlight(id) {
    setAttribute(id, "highlighted", false);
}

function highlighted(id) {
    return getAttribute(id, "highlighted");
}

function clearNodeHighlights() {
    setAttributeAll("nodes", "highlighted", false);
}

function clearEdgeHighlights() {
    setAttributeAll("edges", "highlighted", false);
}

function color(id, color) {
    if ( arguments.length === 1 ) {
        return getAttribute(id, "color");
    }
    setAttribute(id, "color", color);
}

function setColor(id, color) {
    setAttribute(id, "color", color);
}

function uncolor(id) {
    setAttribute(id, "color", undefined);
}

function getColor(id) {
    return getAttribute(id, "color");
}

function hasColor(id) {
    return getAttribute(id, "color") !== undefined;
}

function clearNodeColors() {
    setAttributeAll("nodes", "color", undefined);
}

function clearEdgeColors() {
    setAttributeAll("edges", "color", undefined);
}

/*
 * LABELS
 */

function label(id, label) {
    if ( arguments.length === 1 ) {
        return getAttribute(id, "label");
    }
    setAttribute(id, "label", label);
}

function unlabel(id) {
    setAttribute(id, "label", "");
}

function getLabel(id) {
    return getAttribute(id, "label");
}

function setLabel(id, label) {
    setAttribute(id, "label", label); 
}

function hasLabel(id) {
    let label = getAttribute(id, "label");
    return label !== undefined && label !== "";
}

function clearNodeLabels() {
    setAttributeAll("nodes", "label", "");
}

function clearEdgeLabels() {
    setAttributeAll("edges", "label", "");
}

/*
 * WEIGHTS
 */

function setWeight(id, weight) {
    setAttribute(id, "weight", weight);
}

function clearWeight(id) {
    setAttribute(id, "weight", undefined);
}

function weight(id) {
    return getAttribute(id, "weight");
}

function getWeight(id) {
    return getAttribute(id, "weight");
}

function hideWeight(id) {
    setAttribute(id, "weightHidden", true);
}

function hideLabel(id) {
    setAttribute(id, "labelHidden", true)
}

function showWeight(id) {
    setAttribute(id, "weightHidden", false);
}

function hasWeight(id) {
    let weight = getAttribute(id, "weight")
    return weight !== undefined;
}

function clearNodeWeights() {
    setAttributeAll("nodes", "weight", undefined);
}

function clearEdgeWeights() {
    setAttributeAll("edges", "weight", undefined);
}

/*
 * HIDE/SHOW NODE PROPERTIES
 */

function isHidden(id) {
    return getAttribute(id, "hidden") === true;
}

function hideNode(node) {
    setAttribute(node, "hidden", true);
}

function showNode(node) {
    setAttribute(node, "hidden", false);
}

function hideNodeWeight(node) {
    setAttribute(node, "weightHidden", true);
}

function hideAllNodeWeights() {
    setAttributeAll("nodes", "weightHidden", true);
}

function showNodeWeight(node) {
    setAttribute(node, "weightHidden", false);
}

function showAllNodeWeights() {
    setAttributeAll("nodes", "weightHidden", false);
}

function hideNodeLabel(node) {
    setAttribute(node, "labelHidden", true);
}

function hideAllNodeLabels() {
    setAttributeAll("nodes", "labelHidden", true);
}

function showNodeLabel(node) {
    setAttribute(node, "labelHidden", false);
}

function showAllNodeLabels() {
    setAttributeAll("nodes", "labelHidden", false);
}

/*
 * HIDE/SHOW EDGE PROPERTIES
 */

function hideEdge(edge) {
    setAttribute(edge, "hidden", true);
}

function showEdge(edge) {
    setAttribute(edge, "hidden", false);
}

function hideEdgeWeight(edge) {
    setAttribute(edge, "weightHidden", true);
}

function hideAllEdgeWeights() {
    setAttributeAll("edges", "weightHidden", true);
}

function showEdgeWeight(edge) {
    setAttribute(edge, "weightHidden", false);
}

function showAllEdgeWeights() {
    setAttributeAll("edges", "weightHidden", false);
}

function hideEdgeLabel(edge) {
    setAttribute(edge, "labelHidden", true);
}

function hideAllEdgeLabels() {
    setAttributeAll("edges", "labelHidden", true);
}

function showEdgeLabel(edge) {
    setAttribute(edge, "labelHidden", false);
}

function showAllEdgeLabels() {
    setAttributeAll("edges", "labelHidden", false);
}


/*
 * NODE SHAPE
 */

function shape(id) {
    return getAttribute(id, "shape");
}

function getShape(id) {
    return getAttribute(id, "shape");
}

function setShape(id, shape) {
    setAttribute(id, "shape", shape);
}

function clearShape(id) {
    setAttribute(id, "shape", undefined);
}

function hasShape(id) {
    return getAttribute(id, "shape") !== undefined;
}

function clearNodeShapes() {
    setAttributeAll("nodes", "shape", undefined);
}

/*
 * NODE NORDER WIDTH
 */

function borderWidth(id) {
    return getAttribute(id, "borderWidth");
}

function setBorderWidth(id, borderWidth) {
    setAttribute(id, "borderWidth", borderWidth);
}

function clearBorderWidth(id) {
    setAttribute(id, "borderWidth", undefined);
}

function hasBorderWidth(id) {
    return getAttribute(id, "borderWidth") !== undefined;
}

function clearNodeBorderWidths() {
    setAttributeAll("nodes", "borderWidth", undefined);
}

/*
 * NODE SHADING
 */

function backgroundOpacity(id) {
    return getAttribute(id, "backgroundOpacity");
}

function setBackgroundOpacity(id, backgroundOpacity) {
    setAttribute(id, "backgroundOpacity", backgroundOpacity);
}

function clearBackgroundOpacity(id) {
    setAttribute(id, "backgroundOpacity", undefined);
}

function hasBackgroundOpacity(id) {
    return getAttribute(id, "backgroundOpacity") !== undefined;
}

function clearNodeBackgroundOpacities() {
    setAttributeAll("nodes", "backgroundOpacity", undefined);
}

/*
 * NODE SIZE
 */

function size(id) {
    return getAttribute(id, "size");
}

function setSize(id, size) {
    setAttribute(id, "size", size)
}

function clearSize(id) {
    setAttribute(id, "size", undefined)
}

function hasSize(id) {
    return getAttribute(id, "size") !== undefined;
}

function clearNodeSizes() {
    setAttributeAll("nodes", "size", undefined)
}

/*
 * EDGE WIDTH
 */

function edgeWidth(id) {
    return getAttribute(id, "width")
}

function setEdgeWidth(id, width) {
    setAttribute(id, "width", width)
}

function clearEdgeWidth(id) {
    setAttribute(id, "width", undefined)
}

function hasEdgeWidth(id) {
    return getAttribute(id, "width") !== undefined
}

function clearEdgeWidths() {
    setAttributeAll("edges", "width", undefined)
}

/*
 * PROMPT FUNCTIONS
 */

/**
 * Prompts the user for input.
 * @param {string} message The prompt message
 * @param {string} error The error message to display if input is invalid
 * @returns {string} The user input
 */
function prompt(message, error = "") {
    if (message === null || message === "") {
        message = "Prompt";
    }

    // Post the message and wait for the thread to resume
    postMessage({ action: "prompt", content: [message, error] });
    wait();

    // Get the result from the shared array
    let len = Atomics.load(sharedArray, 1);
    let promptResult = "";
    for (let i = 0; i < len; i++) {
        promptResult += String.fromCharCode(Atomics.load(sharedArray, i + 2));
    }
    return promptResult;
}

/**
 * Receiving the prompt and options
 * @param {string} message The prompt message
 * @param {string} error The error message to display if input is invalid
 * @param {NodeObject[]} list The list of options
 * @returns {string} promptResult 
 */
function promptFrom(message, list, error) {
    if (list.length === 0) throw new Error("Cannot prompt when no valid options exist.");
    if ( error === null || error === undefined || error === "" ) {
        error = " is not a valid value";
    }
    let promptResult = prompt(message);
    // true if the result is chosen randomly, as first or as last
    // no point - see below
    let resultChosen = false;
    while ( ! list.includes(promptResult) ) {
        promptResult = prompt(message, `'${String(promptResult)}' ${error}, type '?' to pick a random item, '!' for first or '$' for last item.  Otherwise, pick a value from  ${list}`);
        if ( promptResult === '?' ) {
            const randomIndex = Math.floor(Math.random() * list.length);
            promptResult = list[randomIndex];
            resultChosen = true;
            break;
        }
        if ( promptResult === '!' ) {
            promptResult = list[0];
            resultChosen = true;
            break;
        }
        if ( promptResult === '$' ) {
            promptResult = list[list.length-1];
            resultChosen = true;
            break;
        }
    }
    if ( resultChosen ) {
        speak(`${promptResult} chosen`);
    }
    return promptResult;
}

function promptBoolean(message) {
    return promptFrom(message, ["y", "n"], "Error: Must enter either 'y' (yes) or 'n' (no)") === "y";
}

function promptInteger(message) {
    let promptResult = prompt(message);
    while (isNaN(parseInt(promptResult)) || !/^-?[0-9]+$/.test(promptResult)) {
        promptResult = prompt(message, "Error: Must enter an integer");
    }
    return parseInt(promptResult);
}

function promptNumber(message) {
    let promptResult = prompt(message);
    while (isNaN(parseFloat(promptResult)) || !/^[+-]?([0-9]+([.][0-9]*)?|[.][0-9]+)$/.test(promptResult)) {
        promptResult = prompt(message, "Error: Must enter a number");
    }
    return parseFloat(promptResult);
}

function promptNode(message, error) {
    let nodes = getNodes();

    if (nodes.length === 0) {
        throw new Error("Cannot prompt for a node when no valid nodes exist.");
    }
    const nodeId = promptFrom(message, nodes, error);
    postMessage({ action: "gskNodeSelected", nodeId });
    return nodeId;
}

function promptNodeFrom(message, nodes) {
    // If this is a set, make it an array
    if (nodes instanceof Set) {
        nodes = [...nodes.values()];
    }

    if (nodes.length === 0) {
        throw new Error("Cannot prompt for a node when no valid nodes exist.");
    }
    const nodeId = promptFrom(
        message,
        nodes,
        "Node must be from {" + nodes.join(",") + "}"
    );
    postMessage({ action: "gskNodeSelected", nodeId });
    return nodeId;
}

function promptEdge(message) {
    let edges = getEdges();
    if (edges.length === 0) {
        throw new Error("Cannot prompt for an edge when no valid edges exist.");
    }

    // If the graph is directed, put the reversed edges into edges
    let reversedEdges = new Map();
    if ( ! graph.isDirected ) {
        edges.forEach(edge => {
            // Split the edge into source and target
            let split = edge.split(",");

            // If the reversed edge isn't edges, add it to reversedEdges as the key to the original edge value
            if (!edges.includes(`${split[1]},${split[0]}`)) reversedEdges.set(`${split[1]},${split[0]}`, edge);
        });

        // Add the reversed edges
        edges = edges.concat([...reversedEdges.keys()]);
    }

    let promptResult = promptFrom(message, edges, "Error: Must enter a valid Edge ID in source,target format. The valid edges are: " + edges.join(" "));
    return reversedEdges.get(promptResult) || promptResult; // Check if the edge is reversed or not
}

function promptEdgeFrom(message, edges) {
    // If this is a set, make it an array
    if (edges instanceof Set) {
        edges = [...edges.values()];
    }

    if (edges.length === 0) {
        throw new Error("Cannot prompt for a edge when no valid edges exist.");
    }
    return promptFrom(message, edges, "Edge must be from {" + edges.join(",") + "}");
}

/*
 * LAYERED GRAPH ALGORITHMS
 */

/**
 * Layered graph functions 
 * @author Heath Dyer
 */

function isCrossed(e, f) {
    return LayeredGraphInterface.isCrossed(graph, e, f);
}

function crossings(e) {
    return LayeredGraphInterface.crossings(graph, e);
}

function totalCrossings() {
    return LayeredGraphInterface.totalCrossings(graph);
}

function bottleneckCrossings() {
    return LayeredGraphInterface.bottleneckCrossings(graph);
}

function nonVerticality(e) {
    return LayeredGraphInterface.nonVerticality(graph, e);
}

function totalNonVerticality() {
    return LayeredGraphInterface.totalNonVerticality(graph);
}

function bottleneckVerticality() {
    return LayeredGraphInterface.bottleneckVerticality(graph);
}

function setLayerProperty(layer, attribute, value) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = LayeredGraphInterface.setLayerProperty(graph, changeManager, layer, attribute, value);
    postMessage({
        action: "setLayerProperty",
        layer: layer,
        attribute: attribute,
        value: value,
    });
    waitIfNeeded();
}

function setChannelProperty(channel, attribute, value) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = LayeredGraphInterface.setChannelProperty(graph, changeManager, channel, attribute, value);
    postMessage({
        action: "setChannelProperty",
        channel: channel,
        attribute: attribute,
        value: value,
    });
    waitIfNeeded();
}

function setWeightsUp(layer, type) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = LayeredGraphInterface.setWeightsUp(graph, changeManager, layer, type);
    postMessage({
        action: "setWeightsUp",
        layer: layer,
        type: type,
    });
    waitIfNeeded();
}

function setWeightsDown(layer, type) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = LayeredGraphInterface.setWeightsDown(graph, changeManager, layer, type);
    postMessage({
        action: "setWeightsDown",
        layer: layer,
        type: type,
    });
    waitIfNeeded();
}

function setWeightsBoth(layer, type) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = LayeredGraphInterface.setWeightsBoth(graph, changeManager, layer, type);
    postMessage({
        action: "setWeightsBoth",
        layer: layer,
        type: type,
    });
    waitIfNeeded();
}

function setWeights(layer, type) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = LayeredGraphInterface.setWeights(graph, changeManager, layer, type);
    postMessage({
        action: "setWeights",
        layer: layer,
        type: type,
    });
    waitIfNeeded();
}

function sortByWeight(layer) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = LayeredGraphInterface.sortByWeight(graph, changeManager, layer);
    postMessage({
        action: "sortByWeight",
        layer: layer,
    });
    waitIfNeeded();
}

function swap(x, y) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = LayeredGraphInterface.swap(graph, changeManager, x, y);
    postMessage({
        action: "swap",
        x: x,
        y: y
    });
    waitIfNeeded();
}

function nodesOnLayer(layer) {
    return LayeredGraphInterface.nodesOnLayer(graph, layer);
}

function evenlySpacedLayout() {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = LayeredGraphInterface.evenlySpacedLayout(graph, changeManager);
    postMessage({ action: "evenlySpacedLayout", });
    waitIfNeeded();
}

function showPositions(layer) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = LayeredGraphInterface.showPositions(graph, changeManager, layer);
    postMessage({ action: "showPositions", layer: layer, });
    waitIfNeeded();
}

function showIndexes(layer) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = LayeredGraphInterface.showIndexes(graph, changeManager, layer);
    postMessage({ action: "showIndexes", layer: layer, });
    waitIfNeeded();
}

function numberOfLayers() {
    return LayeredGraphInterface.numberOfLayers(graph);
}

function copyNodePositions() {
    return LayeredGraphInterface.copyNodePositions(graph);
}

function applyNodePositions(savedPositions) {
    if (stepDepth === 0) { postMessage({ action: "step" }) }
    [graph, changeManager] = LayeredGraphInterface.applyNodePositions(graph, changeManager, savedPositions);
    postMessage({ action: "applyNodePositions", savedPositions: savedPositions, });
    waitIfNeeded();
}

/*
 * TREE ALGORITHMS
 */

/**
 * Tree functions 
 * @author Bryan Fang
 */

function getParent(nodeId) {
    return TreeInterface.getParent(graph, nodeId);
}

function getChildren(nodeId) {
    return TreeInterface.getChildren(graph, nodeId);
}

function getRoots() {
    return TreeInterface.getRoots(graph);
}

function getRoot() {
    return TreeInterface.getRoot(graph);
}

function isLeaf(nodeId) {
    return TreeInterface.isLeaf(graph, nodeId);
}

function getLeft(nodeId) {
    return TreeInterface.getLeft(graph, nodeId);
}

function getRight(nodeId) {
    return TreeInterface.getRight(graph, nodeId);
}

function setChildren(parent, childOrder) {
  if (stepDepth === 0) { postMessage({ action: "step" }) };
  [graph, changeManager] = TreeInterface.setChildren(graph, changeManager, parent, childOrder)
  postMessage( { action: "setChildren", parent: parent, children: childOrder })
  waitIfNeeded()
}

/**************************************************************/
/*************** End of algorithm methods *********************/
/**************************************************************/

/**
 * Receives the shared array reference, graph string to parse, and a copy of the 
 * algorithm code from the Algorithm which created this thread.
 * @param {Array} message Array containing a message type and message content
 */
self.onmessage = message => { /* eslint-disable-line no-restricted-globals */

    message = message.data;
    console.log("Worker received message:", message[0]);
    if (message[0] === "shared") {
        sharedArray = message[1];
        flags = message[2];

    } else if (message[0] === "graph/algorithm") {
        // Load the graph with isDirected flag
        graph = FileParser.loadGraph(message[4], message[1]);
        graph.isDirected = message[2];

        // Make sure that the stepDepth variable is initialized
        stepDepth = 0;

        // Wait for the user to resume the algorithm
        wait();

        // Evaluate the algorithm
        try {
            // Start running the algorithm
            eval(message[3]); /* eslint-disable-line no-eval */
            // End recording of the last step
            postMessage({ action: "complete" });

        } catch (error) {
            // if there's an error, send a message with the error
            postMessage({ action: "error", error: error });
            throw error
        }
    }
}

// Update this for auto completion
export {
    // Core control functions
    wait,
    waitIfNeeded,
    step,
    
    // Prompt functions
    prompt,
    promptFrom,
    promptBoolean,
    promptInteger,
    promptNumber,
    promptNode,
    promptNodeFrom,
    promptEdge,
    promptEdgeFrom,
    
    // Attribute functions
    setAttribute,
    setAttributeAll,
    getAttribute,
    
    // Output functions
    display,
    clearDisplay,
    speak,
    announce,
    description,
    print,
    
    // List getters
    getNodes,
    getNumberOfNodes,
    getEdges,
    getNumberOfEdges,
    
    // Source and target
    source,
    target,
    getEdgeBetween,
    other,
    setDirected,
    
    // Graph editing
    addNode,
    addEdge,
    deleteNode,
    deleteEdge,
    
    // Position functions
    getPosition,
    getX,
    getY,
    setPosition,
    incrementPosition,
    
    // Adjacencies
    incident,
    incoming,
    outgoing,
    adjacentNodes,
    incomingNodes,
    outgoingNodes,
    degree,
    inDegree,
    outDegree,
    visibleNeighbors,
    
    // Marks
    mark,
    unmark,
    marked,
    clearNodeMarks,
    
    // Highlights
    highlight,
    unhighlight,
    highlighted,
    clearNodeHighlights,
    clearEdgeHighlights,
    
    // Colors
    color,
    uncolor,
    getColor,
    setColor,
    hasColor,
    clearNodeColors,
    clearEdgeColors,
    
    // Labels
    label,
    unlabel,
    getLabel,
    setLabel,
    hasLabel,
    hideLabel,
    clearNodeLabels,
    clearEdgeLabels,
    
    // Weights
    setWeight,
    getWeight,
    clearWeight,
    weight,
    hideWeight,
    showWeight,
    hasWeight,
    clearNodeWeights,
    clearEdgeWeights,
    
    // Hide/Show node properties
    isHidden,
    hideNode,
    showNode,
    hideNodeWeight,
    hideAllNodeWeights,
    showNodeWeight,
    showAllNodeWeights,
    hideNodeLabel,
    hideAllNodeLabels,
    showNodeLabel,
    showAllNodeLabels,
    setWeightsInside,
    
    // Hide/Show edge properties
    hideEdge,
    showEdge,
    hideEdgeWeight,
    hideAllEdgeWeights,
    showEdgeWeight,
    showAllEdgeWeights,
    hideEdgeLabel,
    hideAllEdgeLabels,
    showEdgeLabel,
    showAllEdgeLabels,
    
    // Node shape
    shape,
    getShape,
    setShape,
    clearShape,
    hasShape,
    clearNodeShapes,
    
    // Node border width
    borderWidth,
    setBorderWidth,
    clearBorderWidth,
    hasBorderWidth,
    clearNodeBorderWidths,
    
    // Node shading
    backgroundOpacity,
    setBackgroundOpacity,
    clearBackgroundOpacity,
    hasBackgroundOpacity,
    clearNodeBackgroundOpacities,
    
    // Node size
    size,
    setSize,
    clearSize,
    hasSize,
    clearNodeSizes,
    
    // Edge width
    edgeWidth,
    setEdgeWidth,
    clearEdgeWidth,
    hasEdgeWidth,
    clearEdgeWidths,
    
    // Layered graph functions
    isCrossed,
    crossings,
    totalCrossings,
    bottleneckCrossings,
    nonVerticality,
    totalNonVerticality,
    bottleneckVerticality,
    setLayerProperty,
    setChannelProperty,
    setWeightsUp,
    setWeightsDown,
    setWeightsBoth,
    setWeights,
    sortByWeight,
    swap,
    nodesOnLayer,
    evenlySpacedLayout,
    showPositions,
    showIndexes,
    numberOfLayers,
    copyNodePositions,
    applyNodePositions,

    // Tree Functions
    getParent,
    getChildren,
    getRoots,
    getRoot,
    isLeaf, 
    getLeft,
    getRight,
    setChildren
};
