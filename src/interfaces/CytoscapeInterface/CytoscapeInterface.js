import GraphInterface from "../GraphInterface/GraphInterface"
import { defaultAppearance } from "states/_atoms/atoms";

/**
 * CytoscapeInterface returns the graph represented in cytoscape 
 * element format. Also generates a stylesheet for cytoscape.
 * 
 * @author Henry Morris
 * @author Krisjian Smith
 */

/**
 ***********
 * HELPERS *
 ***********
 */

// minimum size text of a label, independent of node radius
const MIN_LABEL_FONT_SIZE = 14
// this will be the standard size for both nodes and edges - see below
// idea is to use a size based on node radius unless that is smaller than the min
// !!! this idea works only when user changes node radius
//     labels will grow and shrink unconditionally as user zooms in and out
// !!!
let labelFontSize

 function parseAndRound(input) {
    const num = Number(input);
    
    if ( isNaN(num) ) {
        return null;
    }

    // @todo use the symbol for infinity
    if ( num === Infinity ) {
        return 'Inf'
    }

    if ( num === -Infinity ) {
        return '-Inf'
    }

    // Check if it needs to be rounded
    const parts = num.toString().split(".");
    if ( parts.length === 2 && parts[1].length > 2 ) {
      return Math.round(num * 100) / 100;
    }
  
    return num;
  }

/**
 * Returns true if the given attribute of the edge is not undefined, not 
 * an empty string, and is not hidden.
 */
function edgeHasAttribute(edge, attribute) {
    return edge.attributes.has(attribute) &&
           edge.attributes.get(attribute) !== "" &&
           edge.attributes.get(attribute) !== undefined &&
           ! edge.attributes.get(attribute + "Hidden");
}

/**
 * Converts an Edge into a cytoscape element.
 * @param {Edge} edge Edge to parse
 * @returns Cytoscape edge element
 */
function parseEdge(graph, edge) {
    // Identifying data
    let element = {
        group: "edges",
        data: { source: edge.source, target: edge.target }
    }

    // Add attributes
    edge.attributes.forEach((value, name) => {
        element.data[name] = value;
    });

    // Add the edge label to display. Since we put both the label and weight 
    // in the same textbox, we need to put them together
    let text = "";
    let addedWeight = false;

    if ( edgeHasAttribute(edge, "weight") && graph.showEdgeWeights ) {
        addedWeight = true;
        if ( parseAndRound(edge.attributes.get("weight")) ) {
            text += parseAndRound(edge.attributes.get("weight"));
        }
    }
    
    if ( edgeHasAttribute(edge, "label") && graph.showEdgeLabels ) {
        // If we added a weight, separate the label and weight with a newline
        if ( addedWeight ) {
            text += "\n";
        }
        text += edge.attributes.get("label");
    }

    element.data["textToDisplay"] = text;

    // If either the source or target nodes are hidden, then this edge should 
    // also be hidden
    if ( GraphInterface.getNodeAttribute(graph, edge.source, "hidden") || GraphInterface.getNodeAttribute(graph, edge.target, "hidden") ) {
        element.data["hidden"] = true;
    }
    return element;
}

/**
 * Converts a Node into a cytoscape element.
 * @param {Node} node Node to parse
 * @returns Cytoscape node element
 */
function parseNode(graph, node) {
    let scalar = graph.scalar;

    // Identifying data
    let element = {
        group: "nodes",
        data: { id: node.id },
        position: {
            x: scalar.x * node.position.x, // Scale the position
            y: scalar.y * node.position.y
        }
    };

    // Add attributes
    node.attributes.forEach((value, name) => {
        console.log("%%% attribute name is " + name)
        if ( name === "weight" ) {
            const numericalValue = parseAndRound(value)
            if ( numericalValue ) {
                element.data[name] = numericalValue;
            }
        }
        else {
            element.data[name] = value;
        }
    });

    // !!! labels and weights for nodes are handled in Cytoscape.jsx
    // They require an html element !!!

    if ( graph.weightsInside ) {
        element.data["weightInNode"] = true
        element.data["weightHidden"] = true
    }

    // transmits information about desired size of node labels and weights
    //  to Cytoscape.jsx
    // Note: this does not work as intended when user zooms in and out
    //  - measures such as px, mm, etc. expand and contract with the zoom
    //    and there is no easy way to get around this, so don't even try
    element.data["labelFontSize"] = `${labelFontSize}px`
    // Need the following because Cytoscape.jsx does not handle
    //  graph.showNodeLabels and graph.showNodeWeights correctly
    if ( ! graph.showNodeLabels ) {
        element.data["labelHidden"] = true
    }

    if ( ! graph.showNodeWeights ) {
        element.data["weightHidden"] = true
    }

    return element;
}

/**
 ***********
 * GETTERS *
 ***********
 */

/**
 * Generates an array of cytoscape elements from the current graph representation.
 * @returns Array of cytoscape elements to display
 */
function getElements(graph) {
  // define label font size for both nodes and edges
  const standardLabelFontSize = graph.nodeSize / 2
  labelFontSize = standardLabelFontSize > MIN_LABEL_FONT_SIZE ? standardLabelFontSize : MIN_LABEL_FONT_SIZE

  // Create an array of elements
  let elements = [];

  // use sequence numbers to determine the order of appearance for nodes
  let idSequenceNumberPairs = [] 
  graph.nodes.entries().forEach((entry) => {
    idSequenceNumberPairs.push([entry[0], entry[1].sequenceNumber])
  })
  const idSequenceNumberPairsSorted = idSequenceNumberPairs.sort((a, b) => a[1] - b[1]);

  idSequenceNumberPairsSorted.forEach(pair => {
    const node = graph.nodes.get(pair[0]);
    elements.push(parseNode(graph, node));

    // Loop over each edge sourced at this node
    node.edges.forEach(edge => {
      if ( node.id === edge.source ) {
        elements.push(parseEdge(graph, edge));
      }
    });
  });
  return elements;
}

/**
 * Gets the cytoscape stylesheet for the graph.
 * @returns Cytoscape stylesheet
 */
function getStyle(graph, appearance = defaultAppearance) {
    const style =  [
        {
            "selector": "node",
            "style": {
                "width": "label",
                "height": "label",
                "padding": `${graph.nodeSize / 4}px`,
                "backgroundColor": appearance.node,
                "color": appearance.text,
                "borderWidth": `${graph.nodeSize / 10}px`,
                "borderStyle": "solid",
                "borderColor": appearance.text,
                "backgroundOpacity": 1,
                "shape": "ellipse",
                "textValign": "center",
                "visibility": "visible",
                "fontSize": `${graph.nodeSize / 2}px`,
                "overlay-padding": `${graph.nodeSize / 5}px`
            }
        },
        {
            "selector": "edge",
            "style": {
                "label": "data(id)",
                "width": graph.nodeSize / 10,
                "lineColor": appearance.edge,
                "color": appearance.text,
                "targetArrowColor": appearance.edge,
                "targetArrowShape": (graph.isDirected) ? "triangle" : "none",
                "curveStyle": "bezier",
                "overlay-padding": `${graph.nodeSize / 5}px`
            }
        },
        {
            "selector": "node[?marked]",
            "style": {
                "backgroundColor": "orange"
            }
        },
        {
            "selector": "node[?highlighted]",
            "style": {
                "borderWidth": `${graph.nodeSize / 5}px`,
            }
        },
        {
            "selector": "node[?hidden]",
            "style": {
                "visibility": "hidden"
            }
        },
        {
            "selector": "edge[?hidden]",
            "style": {
                "visibility": "hidden"
            }
        },
        {
            "selector": "edge[?highlighted]",
            "style": {
                "width": `${graph.nodeSize / 5}px`
            }
        },
        {
            "selector": "edge[label]",
            "style": {
                "label": "data(textToDisplay)",
                "fontSize": `${labelFontSize}px`,
                "textWrap": "wrap",
                "textBackgroundColor": appearance.background,
                "textBackgroundOpacity": "1.0",
                "textBackgroundPadding": `${graph.nodeSize / 12.5}px`,
                "textBorderOpacity": "1.0",
                "textBorderStyle": "solid",
                "textBorderWidth": `${graph.nodeSize / 25}px`,
                "textBorderColor": appearance.text
            }
        },
        {
            "selector": "edge.directed",
            "style": {
                "targetArrowShape": "triangle"
            }
        },
        {
            "selector": "node[color]",
            "style": {
                "backgroundColor": "data(color)"
            }
        },
        {
            "selector": "node[id]",
                "style": {
                "label": "data(id)"
            }
        },
        {
            "selector": "node[weightInNode]",
            "style": {
                "label": "data(weight)"
            }
        },
        {
            "selector": "node[shape]",
            "style": {
                "shape": "data(shape)" ? "data(shape)" : "ellipse"
            }
        },
        {
            "selector": "node[borderColor]",
            "style": {
                "borderColor": "data(borderColor)"
            }
        },
        {
            "selector": "node[borderWidth]",
            "style": {
                "borderWidth": "data(borderWidth)"
            }
        },
        {
            "selector": "node[backgroundOpacity]",
            "style": {
                "backgroundOpacity": "data(backgroundOpacity)"
            }
        },
        {
            "selector": "node[size]",
            "style": {
                "width": "data(size)",
                "height": "data(size)"
            }
        },
        {
            "selector": "edge[width]",
            "style": {
                "width": "data(width)"
            }
        },
        {
            "selector": "edge[color]",
            "style": {
                "lineColor": "data(color)",
                "targetArrowColor": "data(color)"
            }
        }
    ];

    if ( graph.type === "tree" ) {
        // Add tree specific styles
        style.push(
            {
                "selector": "node[?dummy]",
                "style": {
                    "shape": "square",
                    "backgroundColor": "black",
                    "label": "",
                    "color": "black",
                    "borderColor": "gray",
                    "borderWidth": `${graph.nodeSize / 25}px`,
                    "width": `${graph.nodeSize / 20}px`,
                    "height": `${graph.nodeSize / 20}px`
                }
            }
        );
    }

    return style
}

const CytoscapeInterface = {
    getElements,
    getStyle
}
export default CytoscapeInterface;
