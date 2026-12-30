
export enum SceneType {
  HOME = 'Residential Home',
  BUSINESS = 'Commercial Business',
  CHURCH = 'Church Grounds',
  SCHOOL = 'School Campus',
  PARK = 'Public Park',
  INDUSTRIAL = 'Industrial Site'
}

export interface LandscapeMaterial {
  name: string;
  category: 'Mulch' | 'Grass' | 'Flower' | 'Shrub' | 'Tree' | 'Hardscape';
  description: string;
}

export interface DetectedObject {
  label: string;
  box_2d: [number, number, number, number]; // [ymin, xmin, ymax, xmax]
}

export interface DesignIteration {
  imageUrl: string;
  prompt: string;
  detectedObjects: DetectedObject[];
}

export type AspectRatio = "1:1" | "2:3" | "3:2" | "3:4" | "4:3" | "9:16" | "16:9" | "21:9";
export type ImageQuality = "flash" | "pro";
export type ImageSize = "256" | "512" | "1K" | "2K" | "4K";

export interface DesignState {
  history: DesignIteration[];
  currentIndex: number;
  prompt: string;
  isProcessing: boolean;
  isAnalyzing: boolean;
  sceneType: SceneType;
  selectedMaterials: string[];
  aspectRatio: AspectRatio;
  quality: ImageQuality;
  imageSize: ImageSize;
}

export interface HistoryItem {
  id: string;
  imageUrl: string;
  prompt: string;
  timestamp: number;
}
