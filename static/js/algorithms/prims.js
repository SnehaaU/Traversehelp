function runPrim(graph, startNodeId, animator) {
    const visited = new Set();
    const mstEdges = [];
    let totalWeight = 0;
    let steps = [];
    
    // Convert startNodeId to string to match graph's internal representation
    startNodeId = String(startNodeId);
    
    // Start with the given node
    visited.add(startNodeId);
    
    steps.push({
        type: 'highlight',
        nodeId: startNodeId,
        highlight: true,
        duration: 500
    });
    
    while (visited.size < graph.nodes.length) {
        let minEdge = null;
        let minWeight = Infinity;
        
        // Find the minimum weight edge connecting visited to unvisited
        for (const nodeId of visited) {
            const neighbors = graph.getNeighbors(nodeId);
            for (const neighbor of neighbors) {
                if (!visited.has(neighbor.node)) {
                    if (neighbor.weight < minWeight) {
                        minWeight = neighbor.weight;
                        minEdge = graph.getEdgeBetween(nodeId, neighbor.node);
                    }
                }
            }
        }
        
        if (minEdge === null) break; // Graph is disconnected
        
        // Add the edge to MST
        mstEdges.push(minEdge);
        totalWeight += minWeight;
        const newNodeId = visited.has(minEdge.source) ? minEdge.target : minEdge.source;
        visited.add(newNodeId);
        
        // Animation steps
        steps.push({
            type: 'highlight',
            edge: minEdge,
            highlight: true,
            duration: 500
        });
        
        steps.push({
            type: 'path',
            edge: minEdge,
            isPath: true,
            duration: 500
        });
        
        steps.push({
            type: 'highlight',
            nodeId: newNodeId,
            highlight: true,
            duration: 500
        });
    }
    
    // Build result text
    let resultText = 'Prim\'s Minimum Spanning Tree:\n';
    resultText += `Total Weight: ${totalWeight}\n`;
    resultText += 'Edges in MST:\n';
    mstEdges.forEach(edge => {
        resultText += `${edge.source} — ${edge.target} (Weight: ${edge.weight})\n`;
    });
    
    steps.push({
        type: 'result',
        text: resultText,
        duration: 1000
    });
    
    animator.animateAlgorithm(steps);
}