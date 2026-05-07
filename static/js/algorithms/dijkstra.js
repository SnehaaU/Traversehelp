function runDijkstra(graph, startNodeId, animator) {
    const distances = {};
    const previous = {};
    const visited = new Set();
    const unvisited = new Set();
    let steps = [];
    
    // Initialize distances
    for (const node of graph.nodes) {
        distances[node.id] = Infinity;
        previous[node.id] = null;
        unvisited.add(node.id);
    }
    distances[startNodeId] = 0;
    
    while (unvisited.size > 0) {
        // Find the unvisited node with the smallest distance
        let currentNodeId = null;
        let smallestDistance = Infinity;
        
        for (const nodeId of unvisited) {
            if (distances[nodeId] < smallestDistance) {
                smallestDistance = distances[nodeId];
                currentNodeId = nodeId;
            }
        }
        
        if (currentNodeId === null) break; // No more reachable nodes
        
        // Mark as visited
        unvisited.delete(currentNodeId);
        visited.add(currentNodeId);
        
        steps.push({
            type: 'highlight',
            nodeId: currentNodeId,
            highlight: true,
            duration: 500
        });
        
        // Update distances to neighbors
        const neighbors = graph.getNeighbors(currentNodeId);
        for (const neighbor of neighbors) {
            if (!visited.has(neighbor.node)) {
                const edge = graph.getEdgeBetween(currentNodeId, neighbor.node);
                const altDistance = distances[currentNodeId] + neighbor.weight;
                
                steps.push({
                    type: 'highlight',
                    edge: edge,
                    highlight: true,
                    duration: 300
                });
                
                if (altDistance < distances[neighbor.node]) {
                    distances[neighbor.node] = altDistance;
                    previous[neighbor.node] = currentNodeId;
                }
                
                steps.push({
                    type: 'highlight',
                    edge: edge,
                    highlight: false,
                    duration: 100
                });
            }
        }
    }
    
    // Build result text
    let resultText = 'Dijkstra\'s Shortest Paths from Node ' + startNodeId + ':\n';
    for (const node of graph.nodes) {
        if (node.id !== startNodeId) {
            if (distances[node.id] === Infinity) {
                resultText += `Node ${node.id}: Unreachable\n`;
            } else {
                // Reconstruct path
                const path = [];
                let current = node.id;
                while (current !== null) {
                    path.unshift(current);
                    current = previous[current];
                }
                
                // Highlight the path for this node
                for (let i = 0; i < path.length - 1; i++) {
                    const edge = graph.getEdgeBetween(path[i], path[i+1]);
                    steps.push({
                        type: 'path',
                        edge: edge,
                        isPath: true,
                        duration: (i === 0) ? 500 : 100
                    });
                }
                
                resultText += `Node ${node.id}: ${path.join(' → ')} (Distance: ${distances[node.id]})\n`;
            }
        }
    }
    
    steps.push({
        type: 'result',
        text: resultText,
        duration: 1000
    });
    
    animator.animateAlgorithm(steps);
}