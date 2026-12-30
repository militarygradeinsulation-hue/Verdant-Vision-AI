
import { LandscapeMaterial } from './types';

export const LANDSCAPE_LIBRARY: LandscapeMaterial[] = [
  { name: 'Dark Hardwood Mulch', category: 'Mulch', description: 'Rich dark brown organic mulch, excellent for moisture retention.' },
  { name: 'Red Cedar Mulch', category: 'Mulch', description: 'Natural insect-repelling properties with a warm reddish hue.' },
  { name: 'Black Dyed Mulch', category: 'Mulch', description: 'Striking modern aesthetic with long-lasting color.' },
  { name: 'Kentucky Bluegrass', category: 'Grass', description: 'Lush, fine-textured grass best for northern climates.' },
  { name: 'Bermuda Grass', category: 'Grass', description: 'Heat-tolerant, dense turf perfect for southern regions.' },
  { name: 'Zoysia Grass', category: 'Grass', description: 'Extremely durable and drought-tolerant luxury turf.' },
  { name: 'Hydrangea Macrophylla', category: 'Flower', description: 'Large, rounded flower clusters that add volume and color.' },
  { name: 'English Boxwood', category: 'Shrub', description: 'Classic evergreen shrub ideal for formal hedges.' },
  { name: 'Japanese Maple', category: 'Tree', description: 'Elegant ornamental tree with delicate lacey foliage.' },
  { name: 'White Oak', category: 'Tree', description: 'Majestic shade tree that provides long-term value.' },
  { name: 'River Birch', category: 'Tree', description: 'Fast-growing tree with unique peeling bark for winter interest.' },
  { name: 'Flagstone Pavers', category: 'Hardscape', description: 'Natural stone walkway material for a rustic, high-end look.' }
];

export const SCENE_DESCRIPTIONS: Record<string, string> = {
  'Residential Home': 'Focus on curb appeal, inviting walkways, and foundation plantings.',
  'Commercial Business': 'Professional, low-maintenance landscapes that emphasize branding and accessibility.',
  'Church Grounds': 'Serene, contemplative gardens with seasonal interest and group gathering areas.',
  'School Campus': 'Durable, safe, and educational plant choices with open green spaces.',
  'Public Park': 'Broad vistas, native plantings, and recreational integration.',
  'Industrial Site': 'Functional screening, noise reduction barriers, and hardy ground covers.'
};
