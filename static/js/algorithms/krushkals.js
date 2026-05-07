function runKruskal(graph, animator) {
    console.log("Starting Kruskal's algorithm");
    
    // Make a copy of all edges and sort them by weight
    const edges = [...graph.edges].sort((a, b) => a.weight - b.weight);
    const mstEdges = [];
    let totalWeight = 0;
    const steps = [];
    
    // Union-Find data structure
    const parent = {};
    const rank = {};
    
    // Initialize each node as its own parent
    graph.nodes.forEach(node => {
        parent[node.id] = node.id;
        rank[node.id] = 0;
    });
    
    // Find with path compression
    function find(u) {
        while (parent[u] !== u) {
            parent[u] = parent[parent[u]]; // Path compression
            u = parent[u];
        }
        return u;
    }
    
    // Union by rank
    function union(u, v) {
        const rootU = find(u);
        const rootV = find(v);
        
        if (rootU === rootV) {
            return false; // Already connected
        }
        
        // Union by rank
        if (rank[rootU] > rank[rootV]) {
            parent[rootV] = rootU;
        } else if (rank[rootU] < rank[rootV]) {
            parent[rootU] = rootV;
        } else {
            parent[rootV] = rootU;
            rank[rootU]++;
        }
        return true;
    }
    
    // Process edges in sorted order
    for (const edge of edges) {
        if (union(edge.source, edge.target)) {
            mstEdges.push(edge);
            totalWeight += edge.weight;
            
            // Add animation steps
            steps.push({
                type: 'highlight',
                edge: edge,
                highlight: true,
                duration: 500
            });
            
            steps.push({
                type: 'path',
                edge: edge,
                isPath: true,
                duration: 500
            });
            
            steps.push({
                type: 'highlight',
                nodeId: edge.source,
                highlight: true,
                duration: 200
            });
            
            steps.push({
                type: 'highlight',
                nodeId: edge.target,
                highlight: true,
                duration: 200
            });
            
            // Stop if we've added enough edges
            if (mstEdges.length >= graph.nodes.length - 1) {
                break;
            }
        }
    }
    
    // Prepare result text
    let resultText = "Kruskal's Minimum Spanning Tree:\n";
    resultText += `Total Weight: ${totalWeight}\n`;
    resultText += "Edges in MST:\n";
    
    if (mstEdges.length === 0) {
        resultText += "No edges found (graph might be empty or disconnected)";
    } else {
        mstEdges.forEach(edge => {
            resultText += `${edge.source} ↔ ${edge.target} (${edge.weight})\n`;
        });
    }
    
    steps.push({
        type: 'result',
        text: resultText,
        duration: 1000
    });
    
    console.log("Starting Kruskal's animation with", steps.length, "steps");
    animator.animateAlgorithm(steps);
}