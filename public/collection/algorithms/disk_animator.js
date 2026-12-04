/**
 * A fun way to illustrate node movement. The graph shaped into a disk and spun around.
 */

description("The nodes form a spinning disk. Step forward to move the nodes. Exit the algorithm to stop.")

function getCoordinate(angle) {
    const x= 300 * Math.sin(angle);
    const y= 100 * Math.cos(angle);
    return {x, y};
}

const nodeIds = getNodes();
const numNodes = getNumberOfNodes();
const angleIncrement = 2 * Math.PI / numNodes;

let i = 0;
step(() =>
    {
        for (const nodeId of nodeIds) {
            const newPosition = getCoordinate(i * angleIncrement);
            setPosition(nodeId, newPosition.x, newPosition.y);
            i++;
        }
    }
)

for (let i = 0; true; i+=0.05) {
    let currentNodeIndex = 0;
    step(() => {
        for (const nodeId of nodeIds) {
            const newPosition = getCoordinate(i + currentNodeIndex * angleIncrement);
            setPosition(nodeId, newPosition.x, newPosition.y);
            currentNodeIndex++;
        }
    });
}
