import React, { useState, useEffect } from 'react';
import { FiFilter } from 'react-icons/fi';
import Filter from '../common/Filter';
import { countActiveFilters, FilterOptions, MediaType } from '@/utils/discover';

interface FilterLayoutProps {
    type: MediaType;
    filters: FilterOptions;
    onFilterChange: (filters: FilterOptions) => void;
    children: React.ReactNode;
}

const FilterLayout: React.FC<FilterLayoutProps> = ({ children, type, filters, onFilterChange }) => {
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  // The mobile drawer edits a draft that only applies on "Show results"
  const [draft, setDraft] = useState(filters);
  const activeCount = countActiveFilters(filters);

  // Handle scroll effects
  useEffect(() => {
    let rafId: number | null = null;
    let lastScrolled = window.scrollY > 50;
    if (lastScrolled) {
      setIsScrolled(true);
    }

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        const nextScrolled = window.scrollY > 50;
        if (nextScrolled !== lastScrolled) {
          lastScrolled = nextScrolled;
          setIsScrolled(nextScrolled);
        }
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  // Handle body scroll lock
  useEffect(() => {
    if (isMobileFilterOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isMobileFilterOpen]);

  const openMobileFilter = () => {
    setDraft(filters);
    setIsMobileFilterOpen(true);
  };
  const closeMobileFilter = () => setIsMobileFilterOpen(false);

  return (
    <div className="relative min-h-[calc(100vh-68px)] pt-4">
      {/* Desktop Filter */}
      <aside className="hidden md:block fixed left-3 w-[276px] lg:w-[296px] xl:w-[312px] 
                       top-[84px] bottom-4 glass-panel rounded-[28px] overflow-hidden">
        <Filter type={type} filters={filters} onChange={onFilterChange} />
      </aside>

      {/* Mobile Filter Button */}
      <div className={`md:hidden fixed top-20 right-4 z-40
        transition-transform duration-300 ${isScrolled ? 'translate-y-0' : 'translate-y-[115%]'}`}>
        <button
          type="button"
          onClick={openMobileFilter}
          aria-label="Open filters"
          className="liquid-glass liquid-glass-strong liquid-refract-orb relative flex items-center justify-center w-11 h-11 rounded-full text-white border-fuchsia-300/30 shadow-[0_8px_24px_-6px_rgba(217,70,239,0.5)] transition-transform duration-300 ease-spring hover:scale-110 active:scale-90"
        >
          <FiFilter className="w-5 h-5" />
          {activeCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[11px] font-semibold text-neutral-950">
              {activeCount}
            </span>
          )}
        </button>
      </div>

      {/* Mobile Filter Drawer */}
      {isMobileFilterOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={closeMobileFilter} />
          <div className="liquid-glass liquid-glass-strong fixed right-0 top-0 bottom-0 w-full max-w-[90%] sm:max-w-[400px] overflow-hidden rounded-l-[28px]">
            <Filter
              type={type}
              filters={draft}
              onChange={setDraft}
              onClose={closeMobileFilter}
              onApply={() => {
                onFilterChange(draft);
                closeMobileFilter();
              }}
              isMobile
            />
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="md:pl-[292px] lg:pl-[312px] xl:pl-[328px]">
        <div className="p-2 md:p-4">
          {children}
        </div>
      </main>
    </div>
  );
};

export default FilterLayout;
