import produce, { enableMapSet } from "immer";
import ChangeObject from "states/ChangeManager/ChangeObject";
import Edge from "states/Graph/GraphElement/Edge";
import Node from "states/Graph/GraphElement/Node";
import SpeechInterface from "interfaces/SpeechInterface/SpeechInterface";

/** Enable maps in immer */
enableMapSet();

/**
 * GraphInterface contains getters and setters used to interact with Graph objects.
 * Graphs are passed in as arguments to the functions and a value is returned. If
 * using a setter, both a Graph and ChangeManager are passed in and new objects for
 * the Graph and ChangeManager are returned, which are used to update the state in
 * React.
 *
 * @author Henry Morris
 * @author Krisjian Smith
 * @author Ziyu Wang
 * @author Michael Richardson
 */

/**
 * --------- HELPERS -----------
 */

/**
 * Generates the next unique node id from the given list of nodes.
 * Uniqueness is guaranteed by incrementing latestIdNumber.
 * @param {Node[]} nodes Array of nodes to check
 * @returns New node id
 */
function generateId(graph) {
  while ( graph.nodes.has(String(latestIdNumber)) ) latestIdNumber++;
  return String(latestIdNumber);
}

let latestIdNumber = 0;

/**
 * @returns a new sequence number
 * Sequence numbers are used to guide the left to right ordering of nodes in a tree.
 * The easiest way to enforce a new ordering is to generate new sequence numbers
 *  for the nodes involved.
 */
function generateSequenceNumber() {
  return currentSequenceNumber++
}

function resetSequenceNumbers() {
  currentSequenceNumber = 0
}

let currentSequenceNumber = 0

/**
 * @return an edge id constructed from a given source and target
 * @todo this is the only place outside of GraphInterface that "knows" about edge id's
 *       should really be a global utility
 */
function constructEdgeId(source, target) {
    return `${source},${target}`;
}

/**
 * @param {Graph} graph Graph on which to operate
 * @param {Edge} edgeId Id of the edge on which to operate
 * @return the id of the target of the given edge
 * @throws if the edge does not exist
 */
function getTarget(graph, edgeId) {
  verifyGraph(graph);
  const nodes = edgeId.split(",");
  if ( nodes.length !== 2 ) {
    throw new Error(`malformed edge id ${edgeId}`);
  }
  verifyNodes(graph, nodes[0], nodes[1], `get target of edge with id ${edgeId}`)
  return nodes[1];
}

/**
 * @param {Graph} graph Graph on which to operate
 * @param {Edge} edgeId Id of edge on which to operate
 * @return the id of the source of the given edge
 * @throws if the edge does not exist
 */
function getSource(graph, edgeId) {
  verifyGraph(graph);
  const nodes = edgeId.split(",");
  if ( nodes.length !== 2 ) {
    throw new Error(`malformed edge id ${edgeId}`);
  }
  verifyNodes(graph, nodes[0], nodes[1], `get source of edge with id ${edgeId}`)
  return nodes[0];
}

/**
 * @param {Graph} graph Graph on which to operate
 * @param {String} source Source node
 * @param {String} target Target node
 * @returns The edge object between source and target or null if none exists
 */
function getEdge(graph, source, target) {
  console.log(`-> getEdge ${source}, ${target}`)
  console.log("edges =", graph.edges)
  verifyNodes(graph, source, target, `get edge ${constructEdgeId(source, target)}`);
  verifyGraph(graph);
  return graph.edges.get(constructEdgeId(source, target));
}

/**
 * -------- ERROR CHECKING WITHH USEFUL MESSAGES ------------
 */

/**
 * Verifies that both source and target nodes exist in the graph.
 * @param {Graph} graph Graph to check
 * @param {String} source Source node
 * @param {String} target Target node
 * @param {String} action Action description for the error message
 */
function verifyNodes(graph, source, target, action) {
  if ( ! graph.nodes.has(source) && ! graph.nodes.has(target) )
    throw new Error(
      `Cannot ${action} because neither the source (${source}) nor the target (${target}) node exist in the graph`
    );
  if ( ! graph.nodes.has(source) )
    throw new Error(
      `Cannot ${action} because the source node (${source}) does not exist in the graph`
    );
  if ( ! graph.nodes.has(target) )
    throw new Error(
      `Cannot ${action} because the target node (${target}) does not exist in the graph`
    );
}

function verifyGraph(graph) {
    if (graph === undefined) {
        throw new Error("Graph cannot be undefined");
    }
}

/**
 * Throws an error if the given changeManager is undefined or not a ChangeManager object
 * @param {Graph} graph the graph to check
 */
function verifyChangeManager(changeManager) {
    if (changeManager === undefined) {
        throw new Error("changeManager cannot be undefined");
    }
}

/**
 * Throws an error if the given graph and/or changeManager are undefined
 * @param {Graph} graph the graph to check
 * @param {ChangeManager} changeManager the ChangeManager to check
 */
function verifyGraphChangeManager(graph, changeManager) {
    verifyGraph(graph);
    verifyChangeManager(changeManager);
}

/**
 * ------------ CHANGE MANAGER FUNCTIONS ----------------
 */

/**
 * @todo Some of this code could be greatly simplified if actions that added and deleted edges were encapsulated
 *  - addTheEdge(graph, source, destination)
 *  - deleteTheEdge(graph, source, destination)
 * A similar thing can be done with nodes.
 * Bonus: These functions could be called from FileParser
 */

/**
 * Records a new change in the given change manager.
 * @param {ChangeManager} changeManager Change manager to which to add
 * @param {ChangeObject[]} change Changes to log
 * @returns Updated change manager
 */
function recordChange(changeManager, change) {
  console.log("-> recordChange", change, "manager =", changeManager)
    
    // If the change manager is not recording, save the change to the
    // main list of changes
    if ( ! changeManager.isRecording ) {
        console.log("<- recordChange, not recording")
        return produce(changeManager, (draft) => {
            // Remove all changes after the current index
            draft.changes = draft.changes.slice(0, draft.index);

            // Push the new change
            draft.changes.push(change);

            // Increment the index
            draft.index++;
        });
    }
    
    // If the change manager is recording, save the change to the
    // temporary list of changes, and return
    console.log("<- recordChange, recording")
    return produce(changeManager, (draft) => {
        
        change.forEach( (changeObj) => {
            draft.recordedChanges.push(changeObj);
        });
    });
}

/**
 * Makes the ChangeManager start recording. When recording, the ChangeManager
 * will not save any new ChangeObjects until the recording is over. When the
 * recording is over, it will save all the ChangeObjects at once, so that they
 * will all be undone/redone at once
 * @param {ChangeManager} changeManager ChangeManager for which to start recording
 * @return Updated change manager
 */
function startRecording(changeManager) {
  // If we are already recording, and startRecording() is called, then something
  // went wrong. We should throw an error to let the user know that something
  // happened
  if (changeManager.isRecording) {
    throw new Error(
      "Cannot start recording because this ChangeManager is already recording"
    );
  }

  const newChangeManager = produce(changeManager, (draft) => {
    // Reset the change list and set the isRecording flag to true
    draft.recordedChanges = [];
    draft.isRecording = true;
  });

  // Return a mutation of the change manager
  return newChangeManager;
}

/**
 * Makes the ChangeManager stop recording. Any changes that happened while recording will be
 * saved as a single entry in the changes list.
 * @param {ChangeManager} changeManager ChangeManager for which to stop recording
 * @returns Updated change manager
 */
function endRecording(changeManager) {
  // If we are not recording, then we cannot stop recording.
  if (! changeManager.isRecording ) {
    throw new Error(
      "Cannot stop recording because this ChangeManager has not started recording"
    );
  }

  // Reset the isRecording flag
  let newChangeManager = produce( changeManager, (draft) => {
    draft.isRecording = false;
  });

  // Record the changes if any were made
  if (newChangeManager.recordedChanges.length !== 0) {
      return recordChange(newChangeManager, newChangeManager.recordedChanges);
  }

  // Return the change manager
  return newChangeManager;
}

/**
 * Undoes the ChangeObjects in the given change manager.
 * @param {Graph} graph Graph on which to operate
 * @param {ChangeManager} changeManager ChangeManager from which to undo
 * @returns Updated graph and change manager
 */
function undo(graph, changeManager) {
  // Check if there are any changes to undo
  if (changeManager.index > 0) {
    // Get the previous step and put its changes in reverse order (since we need to undo them in reverse)
    const step = changeManager.changes[changeManager.index - 1].toReversed();

    // Undo the change
    const newGraph = produce(graph, (draft) => {
      step.forEach((change) => {
        console.log(`*UNDO* ${change.action}, change =`, change)
        switch (change.action) {
          case "addNode":
            // when addNode is undone, the incident edges will have already been deleted
            // - the corresponding change objects appear earlier in the list
            draft.nodes.delete(change.current.id);
            console.log("Undoing addNode, nodes =", draft.nodes);
            break;
          case "deleteNode":
            // Here, the change objects for incident edges are later in the list and will be taken care of then
            draft.nodes.set(
              change.previous.id,
              new Node(
                change.previous.id,
                change.previous.seqnum,
                change.previous.position.x,
                change.previous.position.y
              )
            );
            let node = draft.nodes.get(change.previous.id);
            change.previous.attributes.forEach((value, key) => {
              node.attributes.set(key, value);
            });
            break;
          case "addEdge":
            draft.edges.delete(
              constructEdgeId(change.current.source, change.current.target)
            );
            draft.nodes
              .get(change.current.source)
              .edges.delete(
                constructEdgeId(change.current.source, change.current.target)
              );
            draft.nodes
              .get(change.current.target)
              .edges.delete(
                constructEdgeId(change.current.source, change.current.target)
              );
            break;
          case "deleteEdge":
            draft.edges.set(constructEdgeId(change.previous.source, change.previous.target),
              new Edge(change.previous.source, change.previous.target)
            );
            draft.nodes
              .get(change.previous.source)
              .edges.add(
                constructEdgeId(change.previous.source, change.previous.target));
            draft.nodes
              .get(change.previous.target)
              .edges.add(
                constructEdgeId(change.previous.source, change.previous.target))
            let edge = getEdge(draft, change.previous.source, change.previous.target);
            change.previous.attributes.forEach((value, key) => {
              edge.attributes.set(key, value);
            });
            break;
          case "setNodePosition":
            draft.nodes.get(change.previous.id).position =
              change.previous.position;
            break;
          case "setNodeAttribute":
            draft.nodes
              .get(change.previous.id)
              .attributes.set(
                change.previous.attribute.name,
                change.previous.attribute.value
              );
            break;
          case "setEdgeAttribute":
            draft.getEdge(draft, change.previous.source, change.previous.target)
              .attributes.set(
                change.previous.attribute.name,
                change.previous.attribute.value
              );
            break;
          case "changeSequenceNumber":
            draft.nodes.get(change.previous.id).sequenceNumber = change.previous.number
            break
          case "setBannerText":
            draft.banner.text = change.previous.text;
            // does nothing - have to yield to the thread running the algorithm
            // Keep display() silent when undoing a banner change.
            if (change.current.shouldSpeak && SpeechInterface.speechIsOn()) {
              SpeechInterface.speakText(`undoing ${change.current.text}`)
            }
            break
          default:
            throw new Error(`unrecognized undo action ${change.action}`)
          }
      });
    });

    const newChangeManager = produce(changeManager, (draft) => {
      draft.index--;
    });

    // Return mutated graph and change manager to trigger re-render
    return [newGraph, newChangeManager];
  }

  // If there are no changes, just return the original objects
  return [graph, changeManager];
}

/**
 * Redoes the ChangeObjects in the given change manager.
 * @param {Graph} graph Graph on which to operate
 * @param {ChangeManager} changeManager ChangeManager from which to redo
 * @returns Updated graph and change manager
 */
function redo(graph, changeManager) {
  // Check if there are any changes to redo
  if ( changeManager.index < changeManager.changes.length ) {
    // Get the next step
    const step = changeManager.changes[changeManager.index];

    // Redo the change
    const newGraph = produce(graph, (draft) => {
      step.forEach((change) => {
        switch (change.action) {
          case "addNode":
            console.log("Redoing addNode, nodes =", draft.nodes);
            draft.nodes.set(
              change.current.id,
              new Node(
                change.current.id,
                change.current.seqnum,
                change.current.position.x,
                change.current.position.y
              )
            );
            console.log("After redoing addNode, nodes =", draft.nodes);
            break;
          case "deleteNode":
            draft.nodes.delete(change.previous.id);
            break;
          case "addEdge":
            draft.edges.set(
                constructEdgeId(change.current.source, change.current.target),
                new Edge(change.current.source, change.current.target)
              );
            draft.nodes
              .get(change.current.source)
              .edges.add(
                constructEdgeId(change.current.source, change.current.target))
            draft.nodes
              .get(change.current.target)
              .edges.add(
                constructEdgeId(change.current.source, change.current.target))
            break;
          case "deleteEdge":
            draft.edges.delete(constructEdgeId(change.previous.source, change.previous.target))
            draft.nodes
              .get(change.previous.source)
              .edges.delete(
                constructEdgeId(change.previous.source, change.previous.target)
              );
            draft.nodes
              .get(change.previous.target)
              .edges.delete(
                constructEdgeId(change.previous.source, change.previous.target)
              );
            break;
          case "setNodePosition":
            draft.nodes.get(change.current.id).position =
              change.current.position;
            break;
          case "setNodeAttribute":
            draft.nodes
              .get(change.current.id)
              .attributes.set(
                change.current.attribute.name,
                change.current.attribute.value
              );
            break;
          case "setEdgeAttribute":
            getEdge(draft, change.current.source, change.current.target)
              .attributes.set(
                change.current.attribute.name,
                change.current.attribute.value
              );
            break;
          case "changeSequenceNumber":
            console.log(`Redoing changeSequenceNumber, id = ${change.current.id}, seq# =${change.current.number}`);
            draft.nodes.get(change.current.id).sequenceNumber = change.current.number
            break
          case "setBannerText":
            console.log(`redoing setBannerText, text = "${change.current.text}", previous = "${change.previous.text}"`);
            draft.banner.text = change.current.text;
            if (change.current.shouldSpeak && SpeechInterface.speechIsOn()) {// Speak announce() messages during redo, but keep display() silent.
              SpeechInterface.speakText(`${change.current.text}`)
            }
            break
          default:
            throw new Error(`unrecognized redo action ${change.action}`)
        }
      });
    });

    const newChangeManager = produce(changeManager, (draft) => {
      draft.index++;
    });

    // Return mutated graph and change manager to trigger re-render
    return [newGraph, newChangeManager];
  }

  // If there aren't any changes to redo, just return the original objects
  return [graph, changeManager];
}

function revert(graph, changeManager) {
  // annoying to speak all the undo's
  let speechFlag = SpeechInterface.speechIsOn();
  SpeechInterface.setSpeech(false);
  while (changeManager.index > 0) {
    [graph, changeManager] = undo(graph, changeManager);
  }
  // revert to the current speech setting
  SpeechInterface.setSpeech(speechFlag);
  latestIdNumber = 0
  currentSequenceNumber = 0
  return [graph, changeManager];
}

/**
 * --------------- LAYERED GRAPH FUNCTIONS -------------------
 */

/** Recursive function to shift nodes on a layer to the right or left to resolve overlap
 * @param {Graph} graph Graph on which to operate
 * @param {ChangeManager} changeManager ChangeManager to which to push the change
 * @param {Node[]} sortedLayer Array of Nodes for this layer in the desired order (sorted by index)
 * @param {Number} nodeIndex Number pointing to the current node in sortedLayer to evaluate (check for overlap)
 * @param {Boolean} shiftRight Boolean used to determine if the nodes need to shift right or left (based on the direction the node was moved initially)
 * @returns Updated graph and change manager
 */
function shiftNodes(graph, changeManager, sortedLayer, nodeIndex, shiftRight) {
    // Determine the shift "offset" (move one to the right or one to the left)
    let offset;
    if (shiftRight && nodeIndex + 1 < sortedLayer.length) {
        // We need to shift to the right and we haven't reached the end of the layer
        offset = 1;
    } else if (!shiftRight && nodeIndex > 0) {
         // We need to shift to the left and we haven't reached the beginning of the layer
        offset = -1;
    } else {
        // There are no remaining nodes to shift, stop recording changes and return
        let newChangeManager = GraphInterface.endRecording(changeManager);
        return [graph, newChangeManager];
    }

  // Get a reference to the current node and its immediate neighbor (right or left)
  const currentNode = sortedLayer[nodeIndex];
  const nextNode = sortedLayer[nodeIndex + offset];
    
  // If there is overlap, move the neighbor over by one (right or left) and continue the recursive check
  if (currentNode.position.x === nextNode.position.x) {
    // Update the neighbor (nextNode)'s position
    const oldPosition = nextNode.position;
    const newPosition = {
      x: oldPosition.x + offset,
      y: oldPosition.y,
    };

    const newGraph = produce(graph, (draft) => {
      draft.nodes.get(nextNode.id).position = newPosition;
    });

    // Make sure to update the sortedLayer parameter as well
    const newSortedLayer = produce(sortedLayer, (draft) => {
      draft[nodeIndex + offset].position = newPosition;
    });

    // Add the change object to the changeManager (one per node moved)
    const newChangeManager = recordChange(changeManager, [
      new ChangeObject(
        "setNodePosition",
        {
          id: nextNode.id,
          position: oldPosition,
        },
        {
          id: nextNode.id,
          position: newPosition,
        }
      ),
    ]);

    // Continue the recursive check to handle node overlap
    return shiftNodes(newGraph, newChangeManager, newSortedLayer, nodeIndex + offset, shiftRight);
  }
    
    // No more node overlap, stop recording changes and return
    let newChangeManager = GraphInterface.endRecording(changeManager);
    return [graph, newChangeManager];
}

/**
 * Sets a new position for the given node along the same Layer.
 * @param {Graph} graph Graph on which to operate
 * @param {ChangeManager} changeManager ChangeManager to which to push the change
 * @param {String} nodeId Node to move
 * @param {Number} x New x position
 * @returns Updated graph and change manager
 */
function setNodePositionLayered(graph, changeManager, nodeId, x) {
    // Get a reference to the node
    const node = graph.nodes.get(nodeId);

    // Error checking
    if (!node) {
        throw new Error(
        `Cannot set position of node ${nodeId} because it does not exist in the graph`
        );
    }
    if (graph.type !== "layered") {
        throw new Error(
            `Cannot set position of node ${nodeId} because this is not a layered graph`
        );
    }

    // Store old and new values for the position
    let oldPosition = node.position;
    let newPosition = node.position;

    newPosition = {
        x: Math.round(x),
        y: oldPosition.y,
    };

    // Update the node's position
    let newGraph = produce(graph, (draft) => {
        draft.nodes.get(nodeId).position = newPosition;
    });

    // If the node did not move, no need to add a new ChangeRecord
    if (newPosition.x === oldPosition.x) {
        return [newGraph, changeManager];
    }

    let newChangeManager = GraphInterface.startRecording(changeManager);

    // Add the change object to the changeManager
    newChangeManager = recordChange(newChangeManager, [
        new ChangeObject(
        "setNodePosition",
        {
            id: nodeId,
            position: oldPosition,
        },
        {
            id: nodeId,
            position: newPosition,
        }
        ),
    ]);

    /** Algorithm to update node indices and address any node overlap by shifting nodes recursively */
    // Determine wether the node is moving to the right or left (important for node ordering and shift direction)
    let movedRight = newPosition.x > oldPosition.x;

    // Assemble a list of node references for this layer, sorted by X coordinate. 
    // If the moved node overlaps an existing node on this layer, it will be positioned
    // to the right of the existing node if movedRight and to the left of the existing node
    // if !movedRight.
    const sortedLayer = Array.from(newGraph.nodes.values())
        // Filter the nodes to only those on the same layer
        .filter(n => n.layer === node.layer)
        // Sort the nodes by X coordinate (ascending order)
        .sort((a, b) => {
            const difference = a.position.x - b.position.x;
            // If two nodes overlap, one must be the node that just moved
            if (difference === 0) {
                // Place the moved node to the right if movedRight and to the left if !movedRight
                if (a.id === node.id)
                    return movedRight ? 1 : -1;
                else
                    return movedRight ? -1 : 1;
            }
            // In the case of no overlap, sort by X coordinate
            return difference;
        });
    
    // Now that sortedLayer is in the proper order (after movement), we can update the node indices for this layer
    newGraph = produce(newGraph, (draft) => {
        sortedLayer.forEach((node, index) => draft.nodes.get(node.id).index = index);
    });

    // Now we need to know the index of the moved node (the starting point to shift from)
    const nodeIndex = sortedLayer.findIndex(node => node.id === nodeId)

    // Recursively shift the other nodes on this layer (if needed to resolve overlap)
    return shiftNodes(newGraph, newChangeManager, sortedLayer, nodeIndex, !movedRight);
}

/**
 * ------------- GETTERS --------------
 */

/**
 * Gets the name of the graph and the appropriate file extension.
 * @param {Graph} graph Graph on which to operate
 * @returns String file name for graph.
 */
function getFileName(graph) {
  verifyGraph(graph);
  return graph.name;
}

/**
 * ----- Attribute getters ---------
 */

/**
 * Gets the value of the given node's attribute.
 * @param {Graph} graph Graph on which to operate
 * @param {String} nodeId Node to check
 * @param {String} name Attribute name
 * @returns Attribute value
 */
function getNodeAttribute(graph, nodeId, name) {
  verifyGraph(graph);
  const node = graph.nodes.get(nodeId);
  if ( ! node ) {
    throw new Error("Cannot get the attribute of node " + nodeId + " because no such node exists in the graph");
  }
  return node.attributes.get(name);
}

/**
 * Gets the value of the given edge's attribute.
 * @param {Graph} graph Graph on which to operate
 * @param {String} source Source node
 * @param {String} target Target node
 * @param {String} name Attribute name
 * @returns Attribute value
 */
function getEdgeAttribute(graph, source, target, name) {
  let edge = getEdge(graph, source, target);
  if ( ! edge ) {
    throw new Error("Cannot get attribute of edge " + edge + " because no such edge exists in the graph");
  }
  return edge.attributes.get(name);
}

/**
 * --------- Graph topology getters -----------
 */

/**
 * Gets the edge between the given source and target. If undirected, it
 * will check in both directions.
 * @param {Graph} graph Graph on which to operate
 * @param {String} source Source node
 * @param {String} target Target node
 * @returns Edge between source and target nodes, or undefined if no such edge exists
 */
function getEdgeBetween(graph, source, target) {
  let edge = getEdge(graph, source, target);
  if ( edge === undefined && ! graph.isDirected ) {
    // If undirected, check the opposite as well
    edge = getEdge(graph, target, source);
  }
  return edge;
}

/**
 * Gets the id of the edge between the given source and target.
 * If undirected, it will check in both directions.
 * @param {Graph} graph Graph on which to operate
 * @param {String} source Source node
 * @param {String} target Target node
 * @returns Edge between source and target nodes
 */
function getEdgeIDBetween(graph, source, target) {
  const edge = getEdgeBetween(graph, source, target);
  return constructEdgeId(edge.source, edge.target);
}

/**
 * @param {Graph} graph Graph on which to operate
 * @param {String} source Source node
 * @param {String} target Target node
 * @returns true if an edge exists from the source to the target
 * The primary purpose of this function is as a guard against addEdge
 *  of a duplicate edge during algorithm execution;
 *  a step back (undo) of such an operation will cause a mysterious edge deletion
 */
function edgeExists(graph, source, target) {
  console.log(`-> edge exists ${source}, ${target}`)
  const edge = getEdge(graph, source, target);
  console.log("<- edgeExists, getEdge returned", edge)
  return edge !== undefined && edge !== null
}

/**
 * Gets an array of all edges in the given graph.
 * @param {Graph} graph Graph on which to operate
 * @returns Array of edges in the graph
 */
function getEdgeIds(graph) {
  verifyGraph(graph);
  return [...graph.edges.keys()]
}

/**
 * Returns the total number of edges in the graph.
 * @param {Graph} graph Graph on which to operate
 * @return the total number of edges in the graph
 */
function getNumberOfEdges(graph) {
  verifyGraph(graph);
  return graph.edges.size;
}

/**
 * Returns the total number of nodes in the graph.
 * @param {Graph} graph Graph on which to operate
 * @return the total number of nodes in the graph
 */
function getNumberOfNodes(graph) {
  verifyGraph(graph);
  return graph.nodes.size;
}

/**
 * Gets all edges into and out of the given node.
 * @param {Graph} graph Graph on which to operate
 * @param {String} nodeId Node id
 * @returns Array of all edges incident to nodeId, undefined if nodeId doesn't exist
 */
function getIncidentEdges(graph, nodeId) {
  verifyGraph(graph);
  const node = graph.nodes.get(nodeId);
  if ( ! node ) {
    throw new Error("Cannot get the attribute of node " + nodeId + " because no such node exists in the graph");
  }
  return [...node.edges];
}

/**
 * Gets all adjacent nodes for the given node.
 * @param {Graph} graph Graph on which to operate
 * @param {String} nodeId Node for which to check
 * @returns Array of adjacent nodes
 */
function getAdjacentNodes(graph, nodeId) {
  verifyGraph(graph);
  // Check if the node exists
  if ( ! graph.nodes.has(nodeId) ) {
    throw new Error("Cannot get adjacent nodes of node " + nodeId + " because the node does not exist");
  }
  const incidentEdges = getIncidentEdges(graph, nodeId);
  let adjacentNodes = [];
  for ( const edgeId of incidentEdges ) {
    const edge = graph.get.edges(edgeId);
    if ( nodeId === edge.source ) {
      adjacentNodes.push(edge.target);
    }
    else {
      adjacentNodes.push(edge.source);
    }
  }
  return adjacentNodes;
}

/**
 * Gets all edges incoming to the given node.
 * @param {Graph} graph Graph on which to operate
 * @param {String} target Target node id
 * @returns Array of edges incoming to target, undefined if the target doesn't exist
 */
function getIncomingEdges(graph, target) { 
  verifyGraph(graph);

  // Throw an error if the node doesn't exist
  if ( ! graph.nodes.has(target) ) {
    throw new Error("Cannot get incoming edges of node " + target + " because no node with this id exists in the graph");
  }

  const allIncident = getIncidentEdges(graph, target);
  // Get all edges if undirected
  if ( ! graph.isDirected ) {
    return allIncident;
  }
  // otherwise filter those whose target is the given target
  return allIncident.filter(
    edgeId => graph.edges.get(edgeId).target === target
  );
}

/**
 * Gets all edges ougoing from the given node.
 * @param {Graph} graph Graph on which to operate
 * @param {String} source Source node id
 * @returns Array of edges outgoing from source, undefined if source doesn't exist
 */
function getOutgoingEdges(graph, source) {
  verifyGraph(graph);
  // Return undefined if the node doesn't exist
  if ( ! graph.nodes.has(source) ) {
    throw new Error("Cannot get outgoing edges of node " + source + " because no node with this id exists in the graph");
  }

  const allIncident = getIncidentEdges(graph, source);
  // Get all edges if undirected
  if ( ! graph.isDirected ) {
    return allIncident;
  }
  // otherwise filter those whose source is the given source
  return allIncident.filter(
    edgeId => graph.edges.get(edgeId).source === source
  );
}

/**
 * Gets all nodes outgoing from the given node.
 * @param {Graph} graph Graph on which to operate
 * @param {String} source Node to check
 * @returns Array of outgoing nodes
 */
function getOutgoingNodes(graph, source) {
  verifyGraph(graph);
  // Throw an error if the node doesn't exist
  if ( ! graph.nodes.has(source)) {
    throw new Error("Cannot get incoming nodes of node " + source + " because no node with this id exists in the graph");
  }

  // Get all nodes if undirected
  if ( ! graph.isDirected ) {
    return getAdjacentNodes(graph, source);
  }
  // otherwise use outgoing edges and map each edge to its target
  const outgoing = getOutgoingEdges(graph, source);
  return outgoing.map(edgeId => 
    graph.get.edges(edgeId).target
  );
}

/**
 * Gets all nodes incoming to the given node.
 * @param {Graph} graph Graph on which to operate
 * @param {String} target Node to check
 * @returns Array of incoming nodes
 */
function getIncomingNodes(graph, target) {
  verifyGraph(graph);
  // Throw an error if the node doesn't exist
  if ( ! graph.nodes.has(target)) {
    throw new Error("Cannot get incoming nodes of node " + target + " because no node with this id exists in the graph");
  }

  // Get all adjacent nodes if undirected
  if ( ! graph.isDirected ) {
    return getAdjacentNodes(graph, target);
  }

  // otherwise use incoming edges and map each edge to its source
  const incoming = getIncomingEdges(graph, target);
  return incoming.map(edgeId => 
    graph.get.edges(edgeId).source
  );
}

/**
 * Gets the values of the graph's node map as an array.
 * @param {Graph} graph Graph on which to operate
 * @returns Array of nodes
 */
function getNodes(graph) {
  verifyGraph(graph);
  return [...graph.nodes.values()];
}

/**
 * Gets the values of the graph's nodes as an array of ids.
 * @param {Graph} graph Graph on which to operate
 * @returns Array of node ids
 */
function getNodeIds(graph) {
  verifyGraph(graph);
  return [...graph.nodes.keys()];
}

/**
 * Gets the node opposite the given on the given edge.
 * @param {Graph} graph Graph on which to operate
 * @param {String} nodeId Id of the node to check for
 * @param {String} edgeId Id of the edge to check (Source,Target format)
 * @throws If nodeId does not exist in the graph, or if the given edge does not exist
 * @returns Id of the node opposite the given
 */
function getOppositeNode(graph, nodeId, edgeId) {
  verifyGraph(graph);
  // Error checking
  if ( ! graph.nodes.has(nodeId) )
    throw new Error(
      `Cannot get opposite node of node ${nodeId} because this node does not exist in the graph`
    );
  if ( ! graph.nodes.get(nodeId).edges.has(edgeId) )
    throw new Error(
      `Cannot get the opposite of edge ${edgeId} because this edge does not exist in the graph`
    );

  const edge = graph.edges.get(edgeId);

  if ( edge.source !== nodeId && edge.target !== nodeId ) {
    throw new Error(`Cannot get the opposite node of ${nodeId} along edge ${edgeId} because ${nodeId} is not a node on edge ${edgeId}`);
  }

  // Return the id of the opposite node
  return edge.source === nodeId ? edge.target : edge.source;
}

/**
 * ---------- Geometric (position-related) attributes --------
 */

/**
 * Gets the position of a given node.
 * @param {Graph} graph Graph on which to operate
 * @param {String} nodeId Node id
 * @returns Node position
 */
function getNodePosition(graph, nodeId) {
  verifyGraph(graph);

  // Get the node
  let node = graph.nodes.get(nodeId);

  if (node) {
    return node.position;
  } else {
    // If the node doesn't exist, throw an error
    throw new Error("Cannot get the position of node " + nodeId + " because it does not exist in the Graph");
  }
}

/**
 * Calculates the scalar for the given graph to equalize its size.
 * @param {Graph} graph Graph on which to operate
 * @returns Object of Scalars for the x and y scales
 */
function getScalar(graph) {
  verifyGraph(graph);
  
  // If there is no window, then this graph is being loaded into
  // the thread to run an algorithm. The scalar does not matter
  // in this case, so just return 1, 1
  if (typeof window === "undefined") {
    return { x: 1, y: 1 };
  }

  // If there is 0 or 1 nodes in the graph, return the default value specified in Graph.js (50, 50)
  if (graph.nodes.size <= 1) {
    return graph.scalar;
  }

  const boundingBox = {
    minX: 0,
    minY: 0,
    maxX: 1,
    maxY: 1,
  };
    
  for (const node of graph.nodes.values()) {
    boundingBox.minX = Math.min(boundingBox.minX, node.position.x);
    boundingBox.minY = Math.min(boundingBox.minY, node.position.y);
    boundingBox.maxX = Math.max(boundingBox.maxX, node.position.x);
    boundingBox.maxY = Math.max(boundingBox.maxY, node.position.y);
  }
  const rangeX = boundingBox.maxX - boundingBox.minX;
  const rangeY = boundingBox.maxY - boundingBox.minY;

  let scaleX = window.innerWidth / rangeX;
  let scaleY = window.innerHeight / rangeY;

  if (graph.type !== "layered") {
    scaleX = Math.min(scaleX, scaleY);
    scaleY = Math.min(scaleX, scaleY);
  }

  return {
    x: Math.max(1, Math.round(scaleX)),
    y: Math.max(1, Math.round(scaleY)),
  };
}

/**
 * @returns the text stored in the banner, for display and/or speaking
 */
function getBannerText(graph) {
  verifyGraph(graph);
  return graph.banner.text;
}

/**
 * --------- SETTERS --------------
 */

/**
 * ------------ Addition and deletion ---------
 */

/**
 * Adds a new edge between the given source and target nodes.
 * @param {Graph} graph Graph on which to operate
 * @param {ChangeManager} changeManager ChangeManager to which to push the change
 * @param {String} source Source node
 * @param {String} target Target node
 * @param {Object} attributes Optional attributes
 * @returns Updated graph and change manager
 */
function addEdge(graph, changeManager, source, target, attributes) {
  console.log("-> addEdge, source =", source, "target =", target, "attributes =", attributes);
  console.log("graph =", graph)
  console.log("change manager =", changeManager)
  // Error checking
  verifyNodes(graph, source, target, "create edge");

  const newGraph = produce(graph, (draft) => {
    // Create the edge object
    if ( edgeExists(graph, source, target) ) {
      throw new Error(`addEdge: an edge from ${source} to ${target} already exists`)
    }
    let edge = new Edge(source, target);

    // Set the attributes
    for ( let name in attributes ) {
      edge.attributes.set(name, attributes[name]);
    }
    // Add edge to master list
    draft.edges.set(constructEdgeId(source, target), edge);
    // Add the edge to both the source and target's adjacency lists
    draft.nodes.get(source).edges.add(constructEdgeId(source, target));
    draft.nodes.get(target).edges.add(constructEdgeId(source, target));
    console.log("draft =", draft)
  });

  // Add the change object to the changeManager
  const newChangeManager = recordChange(changeManager, [
    new ChangeObject("addEdge", null, {
      source: source,
      target: target,
    }),
  ]);

  console.log("<- addEdge, newGraph =", newGraph, "newChangeManager =", newChangeManager);

  // Return mutated graph and change manager to trigger re-render
  return [newGraph, newChangeManager];
}

/**
 * Adds a new node at the specified position.
 * @param {Graph} graph Graph on which to operate
 * @param {ChangeManager} changeManager ChangeManager to which to push the change
 * @param {Number} x X position
 * @param {Number} y Y position
 * @param {String} nodeId Optional node id
 * @param {Object} attributes Optional attributes
 * @returns Updated graph and change manager, along with the new node's id
 */
function addNode(graph, changeManager, x, y, nodeId, attributes) {
  console.log("-> addNode, x =", x, "y =", y, "nodeId =", nodeId, "attributes =", attributes, "nodes =", graph.nodes)
  // Throw an error if the id is a duplicate
  verifyGraphChangeManager(graph, changeManager);
  if ( nodeId && graph.nodes.has(nodeId) ) {
    throw new Error(`Cannot add node with duplicate ID ${nodeId}`);
  }

  // If the nodeId argument is passed, use that, otherwise generate an id
  const newNodeId = nodeId || generateId(graph);
  const newSequenceNumber = generateSequenceNumber();
  const weightsInside = graph.weightsInside;

  const newGraph = produce(graph, (draft) => {
    // Create the node
    console.log(`about to create node, inside weight = ${weightsInside}`)
    let node = new Node(newNodeId, newSequenceNumber, Math.round(x), Math.round(y));
    draft.nodes.set(newNodeId, node);
    // Set the attributes if any
    if ( attributes ) {
      attributes.forEach((value, nameId) => {
        node.attributes.set(nameId, value);
      })
    }
    console.log(`added node ${newNodeId}, seqnum = ${newSequenceNumber}`)
  });

  // Add the change object to the changeManager
  let newChangeManager = recordChange(changeManager, [
    new ChangeObject("addNode", null, {
      id: newNodeId,
      position: {
        x: x,
        y: y,
      },
      seqnum: newSequenceNumber,
      attributes: attributes
    })
  ]);
  console.log("<- addNode, nodes =", newGraph.nodes, "newChangeManager =", newChangeManager);

  // Return mutated graph and change manager to trigger re-render
  // Add the node id as the third return value
  return [newGraph, newChangeManager, newNodeId];
}

/**
 * Deletes the specified edge and creates the appropriate ChangeObject.
 * @param {Graph} graph Graph on which to operate
 * @param {ChangeManager} changeManager ChangeManager to which to push the change
 * @param {String} source ID of the source node
 * @param {String} target ID of the target node
 * @returns Updated graph and change manager
 */
function deleteEdge(graph, changeManager, source, target) {
  console.log(`Deleting edge from ${source} to ${target}`);
  // Error checking
  verifyGraphChangeManager(graph, changeManager);
  verifyNodes(graph, source, target, "delete edge");
  if ( ! getEdge(graph, source, target) ) {
    throw new Error(`Cannot delete edge ${source},${target} because the edge does not exist`);
  }

  // Get a copy of the attributes
  const attributes = getEdge(graph, source, target).attributes;

  const newGraph = produce(graph, (draft) => {
    // Delete the edge from master list
    draft.edges.delete(constructEdgeId(source, target));
    // Delete the edge in the nodes
    const sourceEdges = draft.nodes.get(source).edges;
    const targetEdges = draft.nodes.get(target).edges;
    console.log("sourceEdges =", sourceEdges)
    console.log("targetEdges =", targetEdges)
    sourceEdges.delete(constructEdgeId(source, target));
    targetEdges.delete(constructEdgeId(source, target));
  });

  // Add the change object to the changeManager
  const newChangeManager = recordChange(changeManager, [
    new ChangeObject(
      "deleteEdge",
      {
        source: source,
        target: target,
        attributes: attributes
      },
      null
    ),
  ]);

  // Return mutated graph and change manager to trigger re-render
  return [newGraph, newChangeManager];
}

/**
 * Deletes a node and its incident edges from the graph. Creates ChangeObjects
 * for each deletion in the step and returns them in an array.
 * @param {Graph} graph Graph on which to operate
 * @param {ChangeManager} changeManager ChangeManager to which to push the change
 * @param {String} nodeId ID of the node to delete
 * @returns Updated graph and change manager
 */
function deleteNode(graph, changeManager, nodeId) {
  console.log("-> deleteNode, nodeId =", nodeId);
  // Error checking
  if ( ! graph.nodes.has(nodeId) ) {
    throw new Error(
      "Cannot delete node " + nodeId + " because it does not exist in the graph"
    );
  }

  // Keep an array of ChangeObjects for the delete step
  const changeObjects = [];

  const newGraph = produce(graph, (draft) => {
    // Delete each edge and push the change objects into the array
    graph.edges.forEach((edge, edgeId) => {
      // Delete the edge from the master list
      draft.edges.delete(edgeId);
      // Delete the edge in the edge lists of both nodes
      draft.nodes.get(edge.source).edges.delete(edgeId);
      draft.nodes.get(edge.target).edges.delete(edgeId);
      // Push the change object
      // Get the attributes from graph instead of draft so they aren't immer-ized
      changeObjects.push(
        new ChangeObject(
          "deleteEdge",
          {
            source: edge.source,
            target: edge.target,
            attributes: edge.attributes,
          },
          null
        )
      );
    });
    // Finally, delete the node from the node map
    draft.nodes.delete(nodeId);
  });

  // create a change object for the node deletion - this has to come last
  const node = graph.nodes.get(nodeId);
  changeObjects.push(
    new ChangeObject(
     "deleteNode",
      {
        id: node.id,
        seqnum: node.sequenceNumber,
        position: node.position,
        attributes: node.attributes,
      },
      null
    )
  );

  // Add the change objects to the changeManager
  const newChangeManager = recordChange(changeManager, changeObjects);

  console.log("<- deleteNode, graph =", newGraph, "newChangeManager =", newChangeManager);

  // Return mutated graph and change manager to trigger re-render
  return [newGraph, newChangeManager];
}

/**
 * --------- setting attributes ----------
 */

/**
 * Sets a new value for an attribute within an edge and creates a corresponding
 * ChangeObject to record the change.
 * @param {Graph} graph Graph on which to operate
 * @param {ChangeManager} changeManager ChangeManager to which to push the change
 * @param {String} source Source node of the edge for which to set an attribute value
 * @param {String} target Target node of the edge for which to set an attribute value
 * @param {String} name Name of the attribute to set
 * @param {Object} value Balue to set for the attribute
 * @returns Updated graph and change manager
 * @todo Apparently the change occurs only in the edge as it appears in the list
 *       of edges for the source!
 *       The change is not reflected in the edge as it appears to the target!
 */
function setEdgeAttribute(graph, changeManager, source, target, name, value) {
  console.log(`-> setEdgeAttribute, edge id = ${constructEdgeId(source, target)}, attribute = ${name}, value = ${value}`);
  // Error checking
  verifyNodes(graph, source, target, "set attribute of edge");

  const newGraph = produce(graph, (draft) => {
    // Get a reference to the edge
    const edge = draft.getEdge(source, target);

    // Update the edge's attribute
    edge.attributes.set(name, value);
  });

  // Add the change object to the changeManager
  const newChangeManager = recordChange(changeManager, [
    new ChangeObject(
      "setEdgeAttribute",
      {
        source: source,
        target: target,
        attribute: {
          name: name,
          value: getEdge(graph, source, target)
            .attributes.get(name),
        },
      },
      {
        source: source,
        target: target,
        attribute: {
          name: name,
          value: value,
        },
      }
    ),
  ]);
  console.log(`<- setEdgeAttribute`)
  // Return mutated graph and change manager to trigger re-render
  return [newGraph, newChangeManager];
}

/**
 * Sets a new value for an attribute for all edges and creates an array
 * of corresponding ChangeObjects.
 * @param {Graph} graph Graph on which to operate
 * @param {ChangeManager} changeManager ChangeManager to which to push the change
 * @param {String} name Name of the attribute to set
 * @param {Object} value Value to set for the attribute
 * @returns Updated graph and change manager
 */
function setEdgeAttributeAll(graph, changeManager, name, value) {
  // Keep an array of ChangeObjects for the delete step
  const changeObjects = [];

  const newGraph = produce(graph, (draft) => {
    // Loop over each edge
    draft.edges.forEach((edge) => {
      edge.attributes.set(name, value);
    });
  });

  // Loop over each edge
  graph.edges.forEach((edge) => {
    // Push a new change object
    changeObjects.push(
      new ChangeObject(
        "setEdgeAttribute",
        {
          source: edge.source,
          target: edge.target,
          attribute: {
            name: name,
              value: edge.attributes.get(name),
          }
        },
        {
          source: edge.source,
          target: edge.target,
          attribute: {
            name: name,
            value: value,
          },
        }
      )
    );
  });

  // Add the change objects to the change manager
  const newChangeManager = recordChange(changeManager, changeObjects);

  // Return mutated graph and change manager to trigger re-render
  return [newGraph, newChangeManager];
}

/**
 * Sets a new value for an attribute within a node and creates a corresponding
 * ChangeObject to record the change.
 * @param {Graph} graph Graph on which to operate
 * @param {ChangeManager} changeManager ChangeManager to which to push the change
 * @param {String} nodeId Node for which to set an attribute value
 * @param {String} name Name of the attribute to set
 * @param {Object} value Value to set for the attribute
 * @returns Updated graph and change manager
 */
function setNodeAttribute(graph, changeManager, nodeId, name, value) {
  verifyGraphChangeManager(graph, changeManager);
  if ( ! graph.nodes.has(nodeId) ) {
    throw new Error(
      "Cannot set attribute of node " +
        nodeId +
        " because the node does not exist in the graph"
    );
  }

  const newGraph = produce(graph, (draft) => {
    // Update the node's attribute
    draft.nodes.get(nodeId).attributes.set(name, value);
  });

  // Add the change object to the changeManager
  const newChangeManager = recordChange(changeManager, [
    new ChangeObject(
      "setNodeAttribute",
      {
        id: nodeId,
        attribute: {
          name: name,
          value: graph.nodes.get(nodeId).attributes.get(name),
        },
      },
      {
        id: nodeId,
        attribute: {
          name: name,
          value: value,
        },
      }
    ),
  ]);
  // Return mutated graph and change manager to trigger re-render
  return [newGraph, newChangeManager];
}

/**
 * Sets a new value for an attribute for all nodes and creates an array
 * of corresponding ChangeObjects.
 * @param {Graph} graph Graph on which to operate
 * @param {ChangeManager} changeManager ChangeManager to which to push the change
 * @param {String} name Name of the attribute to set
 * @param {Object} value Value to set for the attribute
 * @returns Updated graph and change manager
 */
function setNodeAttributeAll(graph, changeManager, name, value) {
  // Keep an array of ChangeObjects for the delete step
  const changeObjects = [];

  const newGraph = produce(graph, (draft) => {
    // Loop over each node
    draft.nodes.forEach((node) => {
      // Set the attribute
      node.attributes.set(name, value);
    });
  });

  // Loop over each node
  graph.nodes.forEach((node) => {
    // Push a new change object
    changeObjects.push(
      new ChangeObject(
        "setNodeAttribute",
        {
          id: node.id,
          attribute: {
            name: name,
            value: node.attributes.get(name),
          },
        },
        {
          id: node.id,
          attribute: {
            name: name,
            value: value,
          },
        }
      )
    );
  });

  // Add the change objects to the change manager
  const newChangeManager = recordChange(changeManager, changeObjects);

  // Return mutated graph and change manager to trigger re-render
  return [newGraph, newChangeManager];
}

/**
 * ------------ Graph topology setters
 */

/**
 * Sets the directedness of the graph
 * @param {Graph} graph Graph on which to operate
 * @param {Boolean} isDirected Flag for whether the graph is to be directed
 * @returns Updated graph object
 * no change record is created, so global
 */
function setDirected(graph, isDirected) {
  verifyGraph(graph);
  const newGraph = produce(graph, (draft) => {
    draft.isDirected = isDirected;
  });
  return newGraph;
}

/**
 * @returns true iff the graph is directed
 */
function isDirected(graph) {
  return graph.isDirected;
}

/**
 * --------- Setters for graph geometry -------
 */

/**
 * Sets a new position for the given node.
 * @param {Graph} graph Graph on which to operate
 * @param {ChangeManager} changeManager ChangeManager to which to push the change
 * @param {String} nodeId Node to move
 * @param {Number} x New x position
 * @param {Number} y New y position
 * @returns Updated graph and change manager
 */
function setNodePosition(graph, changeManager, nodeId, x, y) {
  // Get a reference to the node
  const node = graph.nodes.get(nodeId);

  // Error checking
  if (!node) {
    throw new Error(
      `Cannot set position of node ${nodeId} because it does not exist in the graph`
    );
  }

  // Defer to the "setNodePositionLayered" function for layered graphs
  if (graph.type === "layered") {
    return setNodePositionLayered(graph, changeManager, nodeId, x);
  } 

  // Store old and new values for the position
  let oldPosition = node.position;
  let newPosition = node.position;

  newPosition = {
    x: Math.round(x),
    y: Math.round(y),
  };

  // Update the node's position
  const newGraph = produce(graph, (draft) => {
    draft.nodes.get(nodeId).position = newPosition;
  });

  // If the node did not move, no need to add a new ChangeRecord
  if (newPosition.x === oldPosition.x && newPosition.y === oldPosition.y) {
    return [newGraph, changeManager];
  }

  // Add the change object to the changeManager
  const newChangeManager = recordChange(changeManager, [
    new ChangeObject(
      "setNodePosition",
      {
        id: nodeId,
        position: oldPosition,
      },
      {
        id: nodeId,
        position: newPosition,
      }
    ),
  ]);

  // Return mutated graph and change manager to trigger re-render
  return [newGraph, newChangeManager];
}

/**
 *  -------- setters for display during algorithm execution
 */

/**
 * Determines whether weights appear inside nodes
 * @param graph
 * @param weightsInside whether or not weights should be inside nodes
 * No change record created, so global
 */
function setWeightsInside(graph, weightsInside) {
  verifyGraph(graph);
  const newGraph = produce(graph, (draft) => {
    draft.weightsInside = weightsInside;
  });
  return newGraph;
}

/**
 * Updates the node size for all nodes in the given graph.
 * @param {Graph} graph Graph on which to operate
 * @param {Number} nodeSize New node size
 * @returns Updated graph object
 * No change record created, so global
 */
function setNodeSize(graph, nodeSize) {
  const newGraph = produce(graph, (draft) => {
    draft.nodeSize = nodeSize;
  });
  return newGraph;
}

/**
 * sets the banner text; called via display() in Thread.js
 * creates an appropriate change object
 *  Also used by announce(); shouldSpeak controls speech during replay.
 * @param {boolean} [shouldSpeak=false] Whether replay should speak this message.
 * @todo replay should apply to anything spoken, not just banner text
 */
function setBannerText(graph, changeManager, text, shouldSpeak = false) {
  console.log(`-> setBannerText to "${text}", was "${graph.banner.text}"`);
  verifyGraphChangeManager(graph, changeManager);

  const newGraph = produce(graph, (draft) => {
    // Delete the edge in the nodes
    draft.banner.text = text;
  });

  // Add the change object to the changeManager
  const newChangeManager = recordChange(changeManager, [
    new ChangeObject(
      "setBannerText",
      {
        text: graph.banner.text
      },
      {
        text: text,
        shouldSpeak: shouldSpeak // Remember whether replay should speak this message.
      }
    ),
  ]);
  // Return mutated graph and change manager to trigger re-render
  return [newGraph, newChangeManager];
}

/**
 * clears the banner text; called as clearBanner in Thread.js
 * creates an appropriate change object
 */
function clearBannerText(graph, changeManager) {
  console.log(`-> clearBannerText, text was "${graph.banner.text}"`);
  verifyGraphChangeManager(graph, changeManager);

  const newGraph = produce(graph, (draft) => {
    // Delete the edge in the nodes
    draft.banner.text = null;
  });

  // Add the change object to the changeManager
  const newChangeManager = recordChange(changeManager, [
    new ChangeObject(
      "setBannerText",
      {
        text: graph.banner.text
      },
      {
        text: null
      }
    ),
  ]);
  // Return mutated graph and change manager to trigger re-render
  return [newGraph, newChangeManager];
}

/**
 * Sets a new value for showEdgeLabels within the graph.
 * @param {Graph} graph Graph on which to operate
 * @param {Boolean} showEdgeLabels Flag for whether to show edge labels
 * @returns Updated graph object
 */
function setShowEdgeLabels(graph, showEdgeLabels) {
  const newGraph = produce(graph, (draft) => {
    draft.showEdgeLabels = showEdgeLabels;
  });
  return newGraph;
}

/**
 * Sets a new value for showEdgeWeights within the graph.
 * @param {Graph} graph Graph on which to operate
 * @param {Boolean} showEdgeWeights Flag for whether to show edge weights
 * @returns Updated graph object
 */
function setShowEdgeWeights(graph, showEdgeWeights) {
  const newGraph = produce(graph, (draft) => {
    draft.showEdgeWeights = showEdgeWeights;
  });
  return newGraph;
}

/**
 * Sets a new value for showNodeLabels within the graph.
 * @param {Graph} graph Graph on which to operate
 * @param {Boolean} showNodeLabels Flag for whether to show node labels
 * @returns Updated graph object
 */
function setShowNodeLabels(graph, showNodeLabels) {
  const newGraph = produce(graph, (draft) => {
    draft.showNodeLabels = showNodeLabels;
  });
  return newGraph;
}

/**
 * Sets a new value for showNodeWeights within the graph.
 * @param {Graph} graph Graph on which to operate
 * @param {Boolean} showNodeWeights Flag for whether to show node weights
 * @returns Updated graph object
 */
function setShowNodeWeights(graph, showNodeWeights) {
  const newGraph = produce(graph, (draft) => {
    draft.showNodeWeights = showNodeWeights;
  });
  return newGraph;
}

/**
 * ------ Miscellaneous ----
 */

/**
 * Converts the graph to a string representation for exporting to a file.
 * @param {Graph} graph Graph on which to operate
 * @returns String representation of the current graph
 */
function toString(graph) {
  let content = "";

  // Possibly start with file identifier
  if ( graph.type === 'tree' ) {
    if ( graph.treeType === 'binary' ) {
      // Binary Tree
      content += "b ";
    }else{
      // Standard (rooted) Tree
      content += "r ";
    }
    // Add the name of the graph
    content += `${graph.name}\n`;
  }

  // Start this file with the header comments
  graph.comments.forEach((comment) => {
    content += `${comment}\n`;
  })

  // Loop over each node
  // Sort by sequence number first
  // use sequence numbers to determine the order of appearance for nodes
  let idSequenceNumberPairs = [] 
  graph.nodes.entries().forEach((entry) => {
    idSequenceNumberPairs.push([entry[0], entry[1].sequenceNumber])
  })
  const idSequenceNumberPairsSorted = idSequenceNumberPairs.sort((a, b) => a[1] - b[1]);

  idSequenceNumberPairsSorted.forEach(pair => {
    const node = graph.nodes.get(pair[0]);
    // Get the attributes string
    let attributesString =
      " " +
      [...node.attributes.entries()]
        .filter(
          ([key, value]) =>
            key !== "weight" &&
            value !== undefined &&
            value !== false &&
            value !== ""
        )
        .map(([key, value]) => `${key}:${value}`)
        .join(" ");

    // Get the weight string
    let weightString =
      node.attributes.get("weight") !== undefined
        ? ` ${node.attributes.get("weight")}`
        : "";
    // @todo not clear what's accomplished by the toFixed() and replace() incantations
    // Add the node line
    if (graph.type === "layered") {
        // Add the node line
            content += `n ${node.id} ${node.layer
            .toFixed(4)
            .replace(/[.,]0000$/, "")} ${node.position.x
            .toFixed(4)
            .replace(/[.,]0000$/, "")}${weightString}${attributesString}\n`;
    }
    else if ( graph.type === "tree" ) {
      // Add the node line (fixes undefined node defns problem)
      content += `n ${node.id} ${0} ${0}${weightString}${attributesString}\n`;
    } 
    else {
        // Add the node line
        content += `n ${node.id} ${node.position.x
            .toFixed(4)
            .replace(/[.,]0000$/, "")} ${node.position.y
            .toFixed(4)
            .replace(/[.,]0000$/, "")}${weightString}${attributesString}\n`;
    }
  });

  // Loop over each edge
  graph.edges.forEach((edge) => {
    let attributesString =
      " " +
      [...edge.attributes.entries()]
        .filter(
         ([key, value]) =>
             key !== "weight" &&
             value !== undefined &&
             value !== false &&
             value !== ""
          )
         .map(([key, value]) => `${key}:${value}`)
         .join(" ");

        // Get the weight string
        let weightString =
          edge.attributes.get("weight") !== undefined
            ? ` ${edge.attributes.get("weight")}`
            : "";

        // Add the edge line
        content += `e ${edge.source} ${edge.target}${weightString}${attributesString}\n`;
      }
    )
  // Return the string
  return content;
}

/** Export an object containing the interface */
const GraphInterface = {
  generateId,
  generateSequenceNumber,
  resetSequenceNumbers,
  getAdjacentNodes,
  getEdge,
  edgeExists,
  getEdgeAttribute,
  getEdgeIDBetween,
  getEdgeIds,
  getFileName,
  getIncidentEdges,
  getIncomingEdges,
  getIncomingNodes,
  getBannerText,
  setBannerText,
  clearBannerText,
  getNodeAttribute,
  getNodeIds,
  getNodePosition,
  getNodes,
  getNumberOfEdges,
  getNumberOfNodes,
  getOppositeNode,
  getOutgoingEdges,
  getOutgoingNodes,
  getScalar,
  getSource,
  getTarget,
  addEdge,
  addNode,
  deleteEdge,
  deleteNode,
  endRecording,
  redo,
  revert,
  setEdgeAttribute,
  setEdgeAttributeAll,
  setDirected,
  isDirected,
  setNodeAttribute,
  setNodeAttributeAll,
  setNodePosition,
  setNodePositionLayered,
  setNodeSize,
  setShowEdgeLabels,
  setShowEdgeWeights,
  setShowNodeLabels,
  setShowNodeWeights,
  setWeightsInside,
  startRecording,
  toString,
  undo,
  recordChange
};
export default GraphInterface;
