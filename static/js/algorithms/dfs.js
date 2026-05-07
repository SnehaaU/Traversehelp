function runDFS(graph, startNodeId, animator) {
    const visited = new Set();
    const traversalOrder = [];
    let steps = [];
    
    function dfs(nodeId) {
        visited.add(nodeId);
        traversalOrder.push(nodeId);
        
        steps.push({
            type: 'highlight',
            nodeId: nodeId,
            highlight: true,
            duration: 500
        });
        
        const neighbors = graph.getNeighbors(nodeId)
            .sort((a, b) => a.node - b.node); // Sort for consistent order
        
        for (const neighbor of neighbors) {
            if (!visited.has(neighbor.node)) {
                const edge = graph.getEdgeBetween(nodeId, neighbor.node);
                steps.push({
                    type: 'highlight',
                    edge: edge,
                    highlight: true,
                    duration: 300
                });
                
                dfs(neighbor.node);
                
                steps.push({
                    type: 'highlight',
                    edge: edge,
                    highlight: false,
                    duration: 100
                });
            }
        }
    }
    
    dfs(startNodeId);
    
    steps.push({
        type: 'result',
        text: `DFS Traversal Order: ${traversalOrder.join(' → ')}`,
        duration: 1000
    });
    
    animator.animateAlgorithm(steps);
}