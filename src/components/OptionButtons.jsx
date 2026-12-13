import { motion } from 'framer-motion';

export default function OptionButtons({
  options = [],
  multiSelect = false,
  selectedValues = [],
  onClick,
}) {
  if (!options || options.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {options.map((opt, idx) => {
        const isSelected = selectedValues.includes(opt.value);

        return (
          <motion.button
            key={opt.value}
            type="button"
            whileTap={{ scale: 0.96 }}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.02 }}
            onClick={() => onClick(opt.value)}
            className={`rounded-full border px-3 py-1.5 text-xs sm:text-sm font-medium shadow-sm backdrop-blur
            ${
              multiSelect
                ? isSelected
                  ? 'bg-menta-700 text-white border-menta-700'
                  : 'bg-white text-slate-700 border-menta-200 hover:border-menta-500 hover:text-menta-800'
                : 'bg-white text-slate-700 border-menta-200 hover:border-menta-500 hover:text-menta-800'
            }`}
          >
            {opt.label}
          </motion.button>
        );
      })}
    </div>
  );
}
