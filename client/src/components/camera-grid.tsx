import { CameraCard } from "./camera-card";
import { Button } from "@/components/ui/button";
import type { Camera } from "@shared/schema";

interface CameraGridProps {
  cameras: Camera[];
  gridLayout: "2x2" | "3x3" | "list";
  onAddCamera: () => void;
  onRefetch: () => void;
}

export function CameraGrid({ cameras, gridLayout, onAddCamera, onRefetch }: CameraGridProps) {
  const gridClasses = {
    "2x2": "grid-cols-1 md:grid-cols-2",
    "3x3": "grid-cols-1 md:grid-cols-2 xl:grid-cols-3",
    "list": "grid-cols-1",
  };

  const maxSlots = gridLayout === "2x2" ? 4 : gridLayout === "3x3" ? 9 : cameras.length + 2;
  const emptySlots = Math.max(0, maxSlots - cameras.length);

  return (
    <div className={`grid ${gridClasses[gridLayout]} 2xl:grid-cols-4 gap-6`}>
      {cameras.map((camera) => (
        <CameraCard 
          key={camera.id} 
          camera={camera} 
          onRefetch={onRefetch}
        />
      ))}
      
      {/* Empty Camera Slots */}
      {Array.from({ length: Math.min(emptySlots, 2) }).map((_, index) => (
        <div
          key={`empty-${index}`}
          className="bg-card border-2 border-dashed border-border rounded-xl flex items-center justify-center min-h-[300px] hover:border-primary/50 transition-colors cursor-pointer group"
          onClick={onAddCamera}
          data-testid={`button-add-camera-slot-${index}`}
        >
          <div className="text-center text-muted-foreground group-hover:text-primary transition-colors">
            <span className="material-icons text-4xl mb-2 block">add_circle_outline</span>
            <div className="text-sm font-medium">Add Camera</div>
            <div className="text-xs">Click to discover new cameras</div>
          </div>
        </div>
      ))}
    </div>
  );
}
