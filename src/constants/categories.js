export const CATEGORIES = {
  expense: [
    { id: 'food', label: 'Food', icon: 'fast-food', color: '#FF7043' },
    { id: 'travel', label: 'Travel', icon: 'airplane', color: '#42A5F5' },
    { id: 'shopping', label: 'Shopping', icon: 'bag-handle', color: '#AB47BC' },
    { id: 'bills', label: 'Bills', icon: 'receipt', color: '#FFCA28' },
    { id: 'health', label: 'Health', icon: 'heart', color: '#EF5350' },
    { id: 'entertainment', label: 'Fun', icon: 'game-controller', color: '#66BB6A' },
    { id: 'other_exp', label: 'Other', icon: 'ellipsis-horizontal', color: '#78909C' },
  ],
  income: [
    { id: 'salary', label: 'Salary', icon: 'cash', color: '#26A69A' },
    { id: 'freelance', label: 'Freelance', icon: 'laptop', color: '#5C6BC0' },
    { id: 'gift', label: 'Gift', icon: 'gift', color: '#EC407A' },
    { id: 'invest', label: 'Investment', icon: 'trending-up', color: '#7E57C2' },
    { id: 'other_inc', label: 'Other', icon: 'ellipsis-horizontal', color: '#78909C' },
  ],
};

export const getCategory = (type, id) => {
  const list = CATEGORIES[type] || [];
  return list.find((c) => c.id === id) || list[list.length - 1];
};
