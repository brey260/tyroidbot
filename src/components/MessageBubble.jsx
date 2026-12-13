import { motion } from 'framer-motion';
import { Bot, User } from 'lucide-react';

export default function MessageBubble({ from = 'bot', text }) {
  const isUser = from === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2 }}
      className={`flex w-full mb-3 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`flex items-end gap-2 max-w-[85%] ${
          isUser ? 'flex-row-reverse' : 'flex-row'
        }`}
      >
        <div
          className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs ${
            isUser
              ? 'border-menta-300 bg-menta-50 text-menta-700'
              : 'border-menta-300 bg-menta-50 text-menta-700'
          }`}
        >
          {isUser ? <User size={16} /> : <Bot size={16} />}
        </div>

        <div
          className={`rounded-2xl px-4 py-2 text-sm leading-relaxed shadow/10 shadow-menta-200/40 whitespace-pre-line ${
            isUser
              ? 'bg-menta-700 text-white rounded-br-sm'
              : 'bg-white text-slate-800 border border-menta-200 rounded-bl-sm'
          }`}
        >
          {text}
        </div>
      </div>
    </motion.div>
  );
}
