import type { StoreCategory } from '../types/pos';

type CategoryFilterOption = 'Todas' | StoreCategory;

interface CategoryFilterProps {
  selectedCategory: CategoryFilterOption;
  onSelectCategory: (category: CategoryFilterOption) => void;
}

const CATEGORIES: CategoryFilterOption[] = [
  'Todas',
  'Frescos y Lácteos',
  'Bebidas',
  'Almacén y Despensa',
  'General',
];

export function CategoryFilter({
  selectedCategory,
  onSelectCategory,
}: CategoryFilterProps) {
  return (
    <section className="mb-6 flex flex-wrap items-center gap-2">
      {CATEGORIES.map((category) => {
        const isActive = selectedCategory === category;

        return (
          <button
            key={category}
            type="button"
            onClick={() => onSelectCategory(category)}
            className={`rounded-md border px-4 py-2 text-sm font-medium transition ${
              isActive
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
            }`}
          >
            {category}
          </button>
        );
      })}
    </section>
  );
}