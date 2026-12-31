/**
 * Exploration mode handles keyboard shortcuts for the following actions,
 * starting at gskCurrentNodeId, which is one of the following
 *  - null if there is no graph loaded
 *  - the first node to be created if no algorithm has changed node attributes
 *  - the last node whose attribute was changed by the algorithm
 * 
 * 1. Cycling through incident edges announcing their attributes
 * 2. Moving to the other endpoint of the current incident edge
 * 3. Moving back to the previous node, an action that can be repeated back to the starting node
 * 
 * All nodes, even hidden ones, are announced when encountered
 * The announced attributes are governed by the attributesToString() function 
 */
import { useEffect, useRef, useState } from "react";
import { useAtom, useAtomValue } from "jotai";
import {
    graphAtom,
    gskModeAtom,
    gskCurrentNodeIdAtom,
    gskNavigationResetAtom,
    speechEnabledAtom
} from "states/_atoms/atoms";
import SpeechInterface from "interfaces/SpeechInterface/SpeechInterface";
import shortcuts, { matchesShortcut } from "config/keyboardShortcuts";

/**
 * @todo Make this a global utility - it's also used in CytoscapeInterface.
 *   There is one exception, however: Infinity should be spoken in full.
 */
function parseAndRound(input) {
    console.log(`-> parseAndRound ${input}`)
    const num = Number(input);
    if ( isNaN(num) ) {
        return 'not a number';
    }
    // @todo use the symbol for infinity
    // if ( num === Infinity ) {
    //     return 'Inf'
    // }
    // if ( num === -Infinity ) {
    //     return '-Inf'
    // }
    if ( num === Infinity || num === -Infinity ) {
        return String(num);
    }
    // Check if it needs to be rounded
    const parts = num.toString().split(".");
    console.log("parts =", parts)
    let rounded = num;
    if ( parts.length === 2 && parts[1].length > 1 ) {
      rounded = Math.round(num * 10) / 10;
    }
    console.log(`<- parseAndRound ${rounded}`)
    return String(rounded);
}

/**
 * @return the source component of an edge id
 * @todo should be a global utility - also used implicitly in GraphInterface
 */
function extractSource(edgeId) {
    const parts = edgeId.split(',');
    return parts[0]; 
}

/**
 * @return the target component of an edge id
 * @todo should be a global utility - also used implicitly in GraphInterface
 */
function extractTarget(edgeId) {
    const parts = edgeId.split(',');
    return parts[1]; 
}

/**
 * @returns a string consisting of the prefix,
 *  followed by a description of each attributes except
 * - ones that are false or empty strings
 * - hidden weights or labels
 * - the fact that weights or labels are hidden
 */
function attributesToString(prefix, element) {
    console.log(`-> attributesToString, prefix ${prefix}, element ${element.id}`)
    console.log("attributes =", element.attributes)
    const parts = [prefix];
    for ( const attribute of element.attributes ) {
        const name = attribute[0];
        const value = attribute[1];
        if (
            value !== undefined &&
            value !== null &&
            value !== false &&
            value !== ""
        ) {
            console.log("attribute =", attribute)
            if ( name === "weight" ) {
                if ( ! element.attributes.get("weightHidden") ) {
                    parts.push(['weight', parseAndRound(value)]);
                }
            }
            else if ( name === "label" ) {
                if ( ! element.attributes.get("labelHidden") ) {
                    parts.push(['label', value]);
                }
            }
            // eliminate any attributes the should not be spoken
            else if ( name !== "weightHidden" && name !== "labelHidden" ) {
                if ( value === true ) {
                    parts.push(name);
                }
                else {
                    parts.push(`${attribute}`);
                }
            }
        }
    }
    console.log(`<- attributesToString ${parts.join(", ")}`)
    return `${parts.join(", ")}.`;
}

/**
 * @return a list of id's of edges incident to the node whose id is nodeId
 * Caution: returns a list of id's only, same as getIncidentEdges in GraphInterface
 */
function getConnections(graph, nodeId) {
    const node = graph.nodes.get(nodeId);
    console.log("-> getConnections", node)
    if ( ! node ) return [];
    const edgeSet = node.edges;
    const toReturn = [...edgeSet];
    console.log("<- getConnections", toReturn) 
    return toReturn;

    // return [...new Set(node.edges.values())].filter(edge => {
    //     const neighborId = edge.source === nodeId
    //         ? edge.target
    //         : edge.source;
    //     const neighbor = graph.nodes.get(neighborId);
    //     return neighbor;
    // });
}

export default function GskExplorer() {
    const graph = useAtomValue(graphAtom);
    const speechEnabled = useAtomValue(speechEnabledAtom);
    const gskMode = useAtomValue(gskModeAtom);
    const navigationReset = useAtomValue(gskNavigationResetAtom);
    const [currentNodeId, setCurrentNodeId] = useAtom(gskCurrentNodeIdAtom);
    const lastAnnouncement = useRef(null);
    const navigationHistory = useRef([]);
    const pendingReturn = useRef(null);
    const [connectionIndex, setConnectionIndex] = useState(-1);

    useEffect(() => {
        navigationHistory.current = [];
        pendingReturn.current = null;
        lastAnnouncement.current = null;
        setConnectionIndex(-1);
    }, [navigationReset]);

    // Restore the crossed edge after returning to a previous node.
    useEffect(() => {
        const entry = pendingReturn.current;
        pendingReturn.current = null;

        if (gskMode && entry && entry.nodeId === currentNodeId) {
            const connections = getConnections(graph, currentNodeId);
            const index = connections.findIndex(edgeId =>
                extractSource(edgeId) === entry.edgeSource &&
                extractTarget(edgeId) === entry.edgeTarget
            );

            setConnectionIndex(index);

            if (index === -1) {
                SpeechInterface.speakText(
                    "The previous edge is no longer available."
                );
            }
        } else {
            setConnectionIndex(-1);
        }
    }, [currentNodeId, graph, gskMode]);

    useEffect(() => {
        if (!gskMode) {
            lastAnnouncement.current = null;
            return;
        }

        if (!speechEnabled) {
            lastAnnouncement.current = null;
        }
        // @todo probably don't need this, but it works for now
        // the right thing to do is setCurrentNodeId and let reAct
        // handle any changes
        let localNodeId = currentNodeId;

        // if currentNodeId has not been defined, use the first node of the graph
        // if there are no nodes, report that the graph is empty and give up
        if (currentNodeId === undefined || currentNodeId === null) {
            if (graph.nodes.size > 0) {
                localNodeId = [...graph.nodes.keys()][0]
            }
            else {
                setCurrentNodeId(null);
                SpeechInterface.speakText("The graph is empty");
                return
            }
        }
        const currentNode = graph.nodes.get(localNodeId);

        let description = null;
        if (currentNode) {
            description = attributesToString(`Node ${localNodeId}`, currentNode);
            const positionDescription = `position ${currentNode.position.x}, ${currentNode.position.y}`;
            description += ", " + positionDescription;
        } else if (currentNodeId !== null) {
            setCurrentNodeId(null);
        }

        // Avoid repeating the same description on unrelated graph updates.
        if (speechEnabled && lastAnnouncement.current !== description) {
            lastAnnouncement.current = description;
            SpeechInterface.speakText(description);
        }
        setCurrentNodeId(localNodeId)
    }, [gskMode, graph, currentNodeId, setCurrentNodeId, speechEnabled, navigationReset]);


    useEffect(() => {
        function onKeyDown(event) {
            if ( ! gskMode ) return;
            if (matchesShortcut(event, shortcuts.gskStopSpeech)) {
                event.preventDefault();
                SpeechInterface.cancelSpeech();
                return;
            }

            if (matchesShortcut(event, shortcuts.gskGoBack)) {
                event.preventDefault();
                SpeechInterface.cancelSpeech();

                let skipped = false;
                while ( navigationHistory.current.length > 0 ) {
                    const entry = navigationHistory.current.pop();
                    const previousNode = graph.nodes.get(entry.nodeId);
                    if ( ! previousNode ) {
                        skipped = true;
                        continue;
                    }

                    if (skipped) {
                        SpeechInterface.speakText(
                            "Unavailable nodes were skipped."
                        );
                    }

                    pendingReturn.current = entry;
                    lastAnnouncement.current = null;
                    setConnectionIndex(-1);
                    setCurrentNodeId(entry.nodeId);
                    return;
                }

                SpeechInterface.speakText(
                    skipped
                        ? "Previous nodes are no longer available."
                        : "No previous node."
                );
                return;
            }

            const next = matchesShortcut(event, shortcuts.gskNextConnection);
            const previous = matchesShortcut(event, shortcuts.gskPreviousConnection);
            const move = matchesShortcut(event, shortcuts.gskMoveToNeighbor);
            const describe = matchesShortcut(event, shortcuts.gskDescribeNode);

            if ( ! next && ! previous && ! move && ! describe ) return;
            event.preventDefault();

            const node = graph.nodes.get(currentNodeId);

            if ( ! node ) {
                SpeechInterface.cancelSpeech();
                SpeechInterface.speakText("No current node available.");
                return;
            }

            const connections = getConnections(graph, currentNodeId);
            if ( describe && ! connections[connectionIndex] ) {
                let toSpeak = attributesToString(`Node ${currentNodeId}`, node);
                toSpeak += `, ${connections.length} incident edge${connections.length === 1 ? "" : "s"}`;
                SpeechInterface.cancelSpeech();
                SpeechInterface.speakText(toSpeak);
                return;
            }

            if ( ! connections.length ) {
                SpeechInterface.cancelSpeech();
                SpeechInterface.speakText("No incident edges.");
                return;
            }

            if ( move ) {
                const selectedEdge = graph.edges.get(connections[connectionIndex]);

                if ( ! selectedEdge ) {
                    SpeechInterface.cancelSpeech();
                    SpeechInterface.speakText(
                        "Choose a connection with Up or Down before moving."
                    );
                    return;
                }

                const neighborId = selectedEdge.source === currentNodeId
                    ? selectedEdge.target
                    : selectedEdge.source;

                navigationHistory.current.push({
                    nodeId: currentNodeId,
                    edgeSource: selectedEdge.source,
                    edgeTarget: selectedEdge.target
                });
                SpeechInterface.cancelSpeech();
                setConnectionIndex(-1);
                setCurrentNodeId(neighborId);
                return;
            }

            const index = describe
                ? connectionIndex
                : connectionIndex < 0
                    ? (next ? 0 : connections.length - 1)
                    : (connectionIndex + (next ? 1 : -1) + connections.length)
                    % connections.length;

            if (!describe) {
                setConnectionIndex(index);
            }

            const edge = graph.edges.get(connections[index]);
            const neighborId = edge.source === currentNodeId
                ? edge.target
                : edge.source;

            let direction = "Edge to";

            if (edge.source === edge.target) {
                direction = "Self-loop at";
            } else if (graph.isDirected) {
                direction = edge.source === currentNodeId
                    ? "Outgoing edge to"
                    : "Incoming edge from";
            }

            let description =
                `${direction} node ${neighborId}. `

            const toSpeak = attributesToString(description, edge)
            SpeechInterface.cancelSpeech();
            SpeechInterface.speakText(toSpeak);
        }

        document.addEventListener("keydown", onKeyDown);

        return () => {
            document.removeEventListener("keydown", onKeyDown);
        };
    }, [gskMode, graph, currentNodeId, connectionIndex, setCurrentNodeId]);

    return null;
}