/**
Allows the user to create a binary search tree with numerical keys using a series of prompts.
Start with empty.tree or bs-example.tree (for testing deletion)
*/

/**
The user will be prompted to enter a number -->
   - If the number is positive, it is added to the tree
   - If the number is negative, it is deleted from the tree
   - If the number is 0, the algorithm stops
Note that duplicate numbers are not allowed in this BST, although it would be
relatively easy to modify the code to allow duplicates.

Unlike many textbook descriptions, this animation uses dummy nodes only to ensure correct display.
A node has at most one dummy child. Thus, there are these cases for non-dummy nodes:
  - node is a leaf; it has no children, *not* two dummy children as in the textbooks
  - node has one real child and one dummy child
  - node has two real children
*/

/**
 * Gets rid of all markings and highlights in the tree, so that the next operation
 * can start fresh
 */
function cleanTree(){
  step(() => {
    clearNodeMarks();
    clearNodeHighlights();
    clearEdgeHighlights();
    clearEdgeColors();
  });
}

/**
 * Used to highlight the path taken to find a node
 * @param nodeId the node to accent
 */
function accentNode(nodeId) {
  color(nodeId, "orange")
}

function unaccent(nodeId) {
  uncolor(nodeId)
}

/**
 * @returns the sibling of the given node
 * @param node the node whose sibling we are finding
 * @assume the node has a parent
 * 
 * @todo add this to Thread.js and TreeInterface.js
 */
function getSibling(node) {
  if ( node === null || node === undefined ) {
    throw new Error(`getSibling called on nonexistent node`);  }
  const parent = getParent(node);
  if ( parent === null || parent === undefined ) {
    throw new Error(`getSibling called on node with ${node}, weight ${weight(node)}, no parent`);
  }
  return getLeft(parent) === node ? getRight(parent) : getLeft(parent);
}

/**
 * checks if a node is a dummy node
 * need to check that the node exists first, since this may be called
 * for a left or right child that does not exist
 * @param nodeId (id of) the node to check
 */
function isDummy(nodeId) {
  if ( nodeId === null || nodeId === undefined ) {
    return false;
  }
  return getAttribute(nodeId, "dummy");
}

// this is sort of superfluous but makes the code more readable
function dummify(nodeId) {
  setAttribute(nodeId, "dummy", true);
}

/**
 * replaces a dummy node with a real node with given weight
 * @param nodeId (id of) the dummy node to replace
 * @param weight the weight of the new node
 */
function undummify(nodeId, weight) {
  step(() => {
    announce(`replacing dummy node with node that has weight ${weight}`)
    setAttribute(nodeId, "dummy", false);
    setWeight(nodeId, weight);
    setAttribute(nodeId, "weightInNode", true);
    hideWeight(nodeId);
    announce(`Added node with weight ${weight}`)
  });
  return nodeId;
}

/**
 * @returns a new (newly created)dummy node
 */
function createDummy(){
  const dummy = addNode()
  setAttribute(dummy, "dummy", true);
  return dummy;
}

//------------------ ADD -------------------

/**
 * Adds a node with weight k to the BST rooted at x
 * @param x a subroot of BST, initially the root of the BST
 * @param k the weight of the node to add
 */
function addNodeBST(x, k) {
  const theWeight = (x === null || x === undefined) ? null : weight(x);
  console.log(`*** -> addNodeBST x = ${x}, weight(x) =  ${theWeight}, dummy? ${isDummy(x)}, k = ${k}`);
  // If empty, make new root
  if ( x === null || x === undefined ) {
    step(() => {
      const newNode = addNode();
      setWeight(newNode, k);
      announce(`done: created root with weight ${k}`);
    })
    return;
  }

  accentNode(x)

  // Found duplicate node
  if ( k === weight(x) ) {
    announce(`Node with key ${k} already exists`);
    return;
  }

  // If a leaf, then add new node and a dummy here
  if ( isLeaf(x) ) {
    if ( isDummy(x) ) {
      undummify(x, k)
      unaccent(x)
      return x
    } 
    step(() => {
      const newNode = addNode();
      setWeight(newNode, k);
      const dummy = createDummy();
      addEdge(x, newNode);
      addEdge(x, dummy)
      if ( k < weight(x) ) {
        announce(`at a leaf with weight ${weight(x)}, adding left child with weight ${k}, dummy right child`)
        setChildren(x, [newNode, dummy])
      } else {
        announce(`at a leaf with weight ${weight(x)}, adding right child with weight ${k}, dummy left child`)
        setChildren(x, [dummy, newNode])
      } 
      announce(`done: added node with weight ${k}`)
    });
    unaccent(x)
    return;
  }

  // Not a leaf, keep searching
  console.log(`Not a leaf, key ${k} at subroot with key ${weight(x)}`);
  if ( k < weight(x) ) {
    step(() => {
      unaccent(x)
      announce(`at node with weight ${weight(x)} greater than ${k}, take left branch`)
    })
    return addNodeBST(getLeft(x), k);
  } else {
    step(() => {
      unaccent(x)
      announce(`at node with weight ${weight(x)} less than ${k}, take right branch`)
    })
    return addNodeBST(getRight(x), k);
  }
}

// ------------- END ADD ------------

/**
 * @returns true if the given node has two real (non-dummy) children
 * @param nodeId (id of) the node to check 
 */
function hasTwoRealChildren(nodeId) {
  if ( isLeaf(nodeId) ) return false;
  const leftChild = getLeft(nodeId);
  const rightChild = getRight(nodeId);
  return leftChild && ! isDummy(leftChild) && rightChild && ! isDummy(rightChild);
}

function isRightChild(nodeId) {
  const parent = getParent(nodeId);
  if ( parent === null || parent === undefined ) {
    throw new Error(`** Error: isRightChild called on node with no parent; id = ${nodeId}, weight = ${weight(nodeId)}`);
  }
  return getRight(parent) === nodeId;
}

// ========= DELETE ===============

/**
 * @returns the in-order predecessor of a given node, i.e.,
 * the node with maximum weight in the left subtree
 * @param currentNode the node whose in-order predecessor we are finding
 */
function findInOrderPredecessor(currentNode) {
  step(() => {
    announce(`looking for inorder predecessor of node with weight ${weight(currentNode)}`)
    accentNode(currentNode)
  })
  // While there is a real right child, go right
  if ( getRight(currentNode) && ! getAttribute(getRight(currentNode), "dummy") ) {
    // If a real right child exists, recur
    unaccent(currentNode)
    return findInOrderPredecessor(getRight(currentNode));
  }

  // If I have no real right child, I am the predecessor
  announce(`no right child, found predecessor at node with weight ${weight(currentNode)}`)
  return currentNode
}

/**
 * handles deletion of a terminal node (a leaf or a node with one child)
 * @param x the node to delete
 * @param isPredecessor true if x is an in-order predecessor,
 *         used only to get a meaningful message
 */
function terminalNodeDeletion(x, isPredecessor) {
  const parent = getParent(x);
  if ( isLeaf(x) ) {
    if ( parent === null || parent === undefined ) {
      // Deleting the root node which is the only node in the tree
      deleteNode(x);
      announce(`Deleted the root: the tree is now empty`);
      return;
    }
    // not the root, so has a parent
    const sibling = getSibling(x);
    if ( isDummy(sibling) ) {
      // delete x and its sibling dummy
      step(() => {
        if ( isPredecessor ) {
          announce(`deleting inorder predecessor with weight ${weight(x)} and its dummy sibling`)
        } else {
          announce(`deleting node with weight ${weight(x)} and its dummy sibling`)
        }
        deleteNode(x);
        deleteNode(sibling);
        unaccent(parent)
      })
      return;
    }
    // sibling is real, so dummify x
    // first delete edge from parent to sibling
    // now set sibling as child of parent in place of x
    // and put a dummy node on the other side
    step(() => {
      if ( isPredecessor ) {
        announce(`deleting predecessor node with weight ${weight(x)}, by turning it into a dummy`)
      } else {
        announce(`deleting node with weight ${weight(x)}, by turning it into a dummy`)
      }
      dummify(x);
    })
    return
  }
  // at this point, x is not a leaf and has one real child and one dummy child
  const leftDummy = isDummy(getLeft(x));
  const theRealChild = leftDummy ? getRight(x) : getLeft(x);
  const theDummyChild = leftDummy ? getLeft(x) : getRight(x);
  // now delete x from the tree and replace if with theRealChild
  // first delete the dummy child to keep it from dangling
  deleteNode(theDummyChild);
  // then replace x with the real child
  if ( parent === null || parent === undefined ) {
    // if x is the root, there is no parent,
    //  so no need to delete edge nor figure out if x is left or right child
    // simply delete it and the real child becomes the new root automatically
    announce(`node with weight ${weight(x)} is the root, so delete it`);
    announce(`new root has weight ${weight(theRealChild)}`);
    deleteNode(x);
    return;
  }
  // x is not the root, so create edge from parent to theRealChild
  // making sure that theRealChild is in the correct position
  // then delete x
  const xIsRightChild = isRightChild(x);
  const sibling = getSibling(x);
  step(()=> {
    if ( isPredecessor ) {
      announce(`delete predecessor node with weight ${weight(x)}`)
    } else {
      announce(`delete node with weight ${weight(x)}`)
    }
    announce(`shift its ${xIsRightChild ? "right" : "left"} child with weight ${weight(theRealChild)} into its place`)

    deleteNode(x);
    addEdge(parent, theRealChild);
    // at this point the parent has edges to the sibling and the real child
    // it remains to determine their order
    if ( xIsRightChild ) {
      setChildren(parent, [sibling, theRealChild]);
    } else {
      setChildren(parent, [theRealChild, sibling]);
    }
  })
  return;
}

/**
 * Deletes a node with weight k from the BST rooted at x
 * @param x a subroot of BST, initially the root of the BST
 * @param k the weight of the node to delete
 */
function deleteNodeBST(x, k) {
  // Couldn't find node we are trying to delete, error
  if ( x === undefined || getAttribute(x, "dummy") || ( isLeaf(x) && k != weight(x) ) ){
    announce(`Could not find node ${k} to delete`);
    return;
  }

  // Not a leaf, and weight(x) not k, keep searching
  display(`looking for node with weight ${k}, weight of current node is ${weight(x)}`)
  accentNode(x);
  if ( k < weight(x) ) {
    unaccent(x)
    return deleteNodeBST(getLeft(x), k);    
  } else if ( k > weight(x) ) {
    unaccent(x)
    return deleteNodeBST(getRight(x), k);
  }

  if ( ! hasTwoRealChildren(x) ) {
    terminalNodeDeletion(x, false);
    return;
  }

  // Has two real children, need to replace x with in-order predecessor

  // Find in-order predecessor
  step(() => {
    announce(`Looking for inorder predecessor of node with weight ${weight(x)}`)
    color(x, "black")
  })
  const predecessor = findInOrderPredecessor(getLeft(x));

  // Replace deleted node weight with in-order predecessor weight
  const predWeight = weight(predecessor);
  step(() => {
    announce(`change weight of node to be deleted to that of predecessor`)
    setWeight(x, predWeight);
    uncolor(x)
    color(predecessor, "black");
  })
  // Now delete the predecessor node, which has at most one child
  terminalNodeDeletion(predecessor, true);
  announce(`deleted node with weight ${k}, replacing it with its predecessor`);
  return
}

// ------------ END DELETE -----------

/**
 * Main loop for adding/deleting nodes in a BST
 */
step(() => {
  setWeightsInside(true)
  setDirected(true);
  cleanTree();
})
let running = true;
announce("Binary search tree animation. To add nodes, give positive weights; to remove, negative and to stop 0")
while ( running ) {
  // the following does not work; something is amiss with prompts and line feeds
  announce("enter another number")
  const weight = promptNumber("Add (weight > 0), remove (-weight) or stop (0)")
  if (weight > 0) {
    announce(`Add node with weight ${weight}`)
    addNodeBST(getRoot(), weight);
  } else if (weight < 0){
    announce(`Delete node with weight ${-weight}`)
    deleteNodeBST(getRoot(), -weight);  
  } else {
    running = false; 
  }
}

announce("The tree is done; the algorithm is finished");
