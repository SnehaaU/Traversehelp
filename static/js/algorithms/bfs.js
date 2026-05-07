function runBFS(graph, startNodeId, animator) {
    const visited = new Set();
    const queue = [startNodeId];
    const traversalOrder = [];
    let steps = [];
    
    visited.add(startNodeId);
    
    while (queue.length > 0) {
        const currentNodeId = queue.shift();
        traversalOrder.push(currentNodeId);
        
        steps.push({
            type: 'highlight',
            nodeId: currentNodeId,
            highlight: true,
            duration: 500
        });
        
        const neighbors = graph.getNeighbors(currentNodeId)
            .sort((a, b) => a.node - b.node); // Sort for consistent order
        
        for (const neighbor of neighbors) {
            if (!visited.has(neighbor.node)) {
                visited.add(neighbor.node);
                queue.push(neighbor.node);
                
                const edge = graph.getEdgeBetween(currentNodeId, neighbor.node);
                steps.push({
                    type: 'highlight',
                    edge: edge,
                    highlight: true,
                    duration: 300
                });
                
                steps.push({
                    type: 'highlight',
                    edge: edge,
                    highlight: false,
                    duration: 100
                });
            }
        }
    }
    
    steps.push({
        type: 'result',
        text: `BFS Traversal Order: ${traversalOrder.join(' → ')}`,
        duration: 1000
    });
    
    animator.animateAlgorithm(steps);
}