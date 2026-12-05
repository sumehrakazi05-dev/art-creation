/**
 * Workflow Contribution Estimate
 * Computes a transparent profile indicating the distribution of effort
 * between human actions, AI generation, and transformations.
 * Note: This is an estimate, not a legal claim of authorship.
 */

const ACTION_WEIGHTS = {
  AI_GENERATION: { type: 'ai', weight: 1.0 },
  AI_UPSCALING: { type: 'ai', weight: 0.2 },
  AI_INPAINTING: { type: 'ai', weight: 0.3 },
  HUMAN_SKETCH: { type: 'human', weight: 1.0 },
  HUMAN_PAINTING: { type: 'human', weight: 1.5 },
  HUMAN_COLOR_EDIT: { type: 'human', weight: 0.4 },
  HUMAN_COMPOSITION: { type: 'human', weight: 0.6 },
  HUMAN_TEXT_EDIT: { type: 'human', weight: 0.3 },
  HUMAN_OBJECT_REMOVAL: { type: 'human', weight: 0.5 },
  HUMAN_OBJECT_ADDITION: { type: 'human', weight: 0.7 },
  IMAGE_IMPORT: { type: 'human', weight: 0.8 }, // Human-originated asset
};

export function calculateContributionProfile(provenanceGraph) {
  let aiScore = 0;
  let humanScore = 0;
  let transformCount = 0;

  let humanOriginatedCount = 0;
  let aiOriginatedCount = 0;

  provenanceGraph.forEach(node => {
    const action = node.actionType;
    const weightData = ACTION_WEIGHTS[action];
    
    if (weightData) {
      if (weightData.type === 'ai') {
        aiScore += weightData.weight;
        if (action === 'AI_GENERATION') aiOriginatedCount++;
      } else {
        humanScore += weightData.weight;
        if (action === 'IMAGE_IMPORT' || action === 'HUMAN_SKETCH') {
          humanOriginatedCount++;
        }
      }
    }
    transformCount++;
  });

  const totalScore = aiScore + humanScore;
  
  if (totalScore === 0) {
    return {
      aiPercentage: 0,
      humanPercentage: 0,
      transformActivity: 0,
      humanOriginatedAssets: 0,
      isAiDominant: false
    };
  }

  return {
    aiPercentage: Math.round((aiScore / totalScore) * 100),
    humanPercentage: Math.round((humanScore / totalScore) * 100),
    transformActivity: transformCount,
    humanOriginatedAssets: humanOriginatedCount,
    isAiDominant: aiScore > humanScore
  };
}
