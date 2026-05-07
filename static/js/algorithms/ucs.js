function runUCS(graph, startNodeId, endNodeId, animator) {
    const priorityQueue = [{ node: startNodeId, cost: 0, path: [startNodeId] }];
    const visited = new Set();
    let steps = [];
    let found = false;
    
    while (priorityQueue.length > 0 && !found) {
        // Sort by cost (priority queue)
        priorityQueue.sort((a, b) => a.cost - b.cost);
        const current = priorityQueue.shift();
        
        if (visited.has(current.node)) continue;
        
        visited.add(current.node);
        
        steps.push({
            type: 'highlight',
            nodeId: current.node,
            highlight: true,
            duration: 500
        });
        
        if (current.node === endNodeId) {
            // Found the target node
            found = true;
            
            // Highlight the path
            for (let i = 0; i < current.path.length - 1; i++) {
                const edge = graph.getEdgeBetween(current.path[i], current.path[i+1]);
                steps.push({
                    type: 'path',
                    edge: edge,
                    isPath: true,
                    duration: (i === 0) ? 500 : 100
                });
            }
            
            steps.push({
                type: 'result',
                text: `Uniform Cost Search Path: ${current.path.join(' → ')}\nTotal Cost: ${current.cost}`,
                duration: 1000
            });
            
            break;
        }
        
        const neighbors = graph.getNeighbors(current.node);
        for (const neighbor of neighbors) {
            if (!visited.has(neighbor.node)) {
                const newCost = current.cost + neighbor.weight;
                const newPath = [...current.path, neighbor.node];
                
                const edge = graph.getEdgeBetween(current.node, neighbor.node);
                steps.push({
                    type: 'highlight',
                    edge: edge,
                    highlight: true,
                    duration: 300
                });
                
                priorityQueue.push({
                    node: neighbor.node,
                    cost: newCost,
                    path: newPath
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
    
    if (!found) {
        steps.push({
            type: 'result',
            text: `No path found from node ${startNodeId} to node ${endNodeId}.`,
            duration: 1000
        });
    }
    
    animator.animateAlgorithm(steps);
}