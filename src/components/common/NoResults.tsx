import React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";

interface NoResultsProps {
  /** Summary of the active filters, empty when there are none. */
  description: string;
  onReset: () => void;
}

const NoResults: React.FC<NoResultsProps> = ({ description, onReset }) => {
  return (
    <div className="liquid-glass flex flex-col items-center justify-center p-10 rounded-[26px] text-center max-w-md mx-auto my-8">
      <div className="flex items-center justify-center w-12 h-12 rounded-full bg-white/[0.06] border border-white/15 mb-4">
        <AlertCircle className="w-6 h-6 text-neutral-300" />
      </div>
      <h3 className="text-lg sm:text-xl font-semibold text-white mb-2">
        No results found
      </h3>
      <p className="text-sm text-neutral-400 mb-6">
        {description
          ? `Nothing matches ${description}. Try removing a filter.`
          : "Try browsing a different category."}
      </p>
      <button onClick={onReset} className="btn-primary px-6 py-2.5 text-sm">
        <RotateCcw className="w-4 h-4" />
        <span>Reset Filters</span>
      </button>
    </div>
  );
};

export default NoResults;
