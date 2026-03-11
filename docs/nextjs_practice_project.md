# Next.js Practice Project: Personal Expense Tracker
## Build This Before AI-BOSS to Master the Stack

---

## Why This Project?

This mini-project covers **every skill** you'll need for AI-BOSS:
- ✅ Next.js 14 App Router
- ✅ Frontend with React + TailwindCSS
- ✅ Backend API Routes
- ✅ Supabase Database
- ✅ TypeScript
- ✅ Data visualization (Recharts)
- ✅ CSV import/export
- ✅ Form handling
- ✅ State management

**Time to complete:** 2-3 days
**Difficulty:** Beginner-Intermediate

---

## What You'll Build

A personal expense tracker where you can:
1. Add expenses (amount, category, date, description)
2. View expenses in a table
3. See spending by category (pie chart)
4. See spending over time (line chart)
5. Import expenses from CSV
6. Export expenses to CSV
7. Calculate total spending and average per category

**This is basically a mini version of AI-BOSS's financial dashboard!**

---

## Tech Stack (Same as AI-BOSS)

- Next.js 14 (App Router)
- TypeScript
- TailwindCSS
- Supabase (PostgreSQL)
- Recharts (charts)
- PapaParse (CSV)

---

## Step-by-Step Guide

### STEP 1: Set Up Project (15 minutes)

```bash
# Create Next.js app
npx create-next-app@latest expense-tracker

# Choose these options:
# ✅ TypeScript: Yes
# ✅ ESLint: Yes
# ✅ Tailwind CSS: Yes
# ✅ src/ directory: Yes
# ✅ App Router: Yes
# ✅ Import alias: Yes (@/*)

cd expense-tracker

# Install dependencies
npm install @supabase/supabase-js
npm install recharts
npm install papaparse
npm install -D @types/papaparse
```

### STEP 2: Set Up Supabase (20 minutes)

**Go to supabase.com:**
1. Sign up / Sign in
2. Create new project: "expense-tracker"
3. Wait for database to provision (~2 minutes)

**Create the database table:**

Go to SQL Editor in Supabase and run:

```sql
-- Create expenses table
CREATE TABLE expenses (
  id BIGSERIAL PRIMARY KEY,
  amount DECIMAL(10, 2) NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX idx_expenses_date ON expenses(date);
CREATE INDEX idx_expenses_category ON expenses(category);

-- Insert some sample data
INSERT INTO expenses (amount, category, description, date) VALUES
  (45.50, 'Food', 'Grocery shopping', '2026-03-01'),
  (12.00, 'Transport', 'Uber to work', '2026-03-02'),
  (150.00, 'Entertainment', 'Concert tickets', '2026-03-05'),
  (30.00, 'Food', 'Dinner with friends', '2026-03-07'),
  (80.00, 'Utilities', 'Electricity bill', '2026-03-10');
```

**Get your credentials:**
- Go to Project Settings → API
- Copy `Project URL` and `anon public key`

**Create `.env.local` file:**

```env
NEXT_PUBLIC_SUPABASE_URL=your_project_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
```

### STEP 3: Create Supabase Client (10 minutes)

Create: `src/lib/supabase.ts`

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// TypeScript types
export type Expense = {
  id: number;
  amount: number;
  category: string;
  description: string | null;
  date: string;
  created_at: string;
};
```

### STEP 4: Create API Routes (30 minutes)

**API Route 1: Get All Expenses**

Create: `src/app/api/expenses/route.ts`

```typescript
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .order('date', { ascending: false });

    if (error) throw error;

    return NextResponse.json({ expenses: data });
  } catch (error) {
    console.error('Error fetching expenses:', error);
    return NextResponse.json(
      { error: 'Failed to fetch expenses' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { amount, category, description, date } = body;

    // Validation
    if (!amount || !category || !date) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('expenses')
      .insert([{ amount, category, description, date }])
      .select();

    if (error) throw error;

    return NextResponse.json({ expense: data[0] });
  } catch (error) {
    console.error('Error creating expense:', error);
    return NextResponse.json(
      { error: 'Failed to create expense' },
      { status: 500 }
    );
  }
}
```

**API Route 2: Delete Expense**

Create: `src/app/api/expenses/[id]/route.ts`

```typescript
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', params.id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting expense:', error);
    return NextResponse.json(
      { error: 'Failed to delete expense' },
      { status: 500 }
    );
  }
}
```

**API Route 3: Get Statistics**

Create: `src/app/api/stats/route.ts`

```typescript
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET() {
  try {
    const { data: expenses, error } = await supabase
      .from('expenses')
      .select('*');

    if (error) throw error;

    // Calculate statistics
    const total = expenses.reduce((sum, exp) => sum + Number(exp.amount), 0);

    // Group by category
    const byCategory = expenses.reduce((acc, exp) => {
      const cat = exp.category;
      if (!acc[cat]) {
        acc[cat] = { category: cat, total: 0, count: 0 };
      }
      acc[cat].total += Number(exp.amount);
      acc[cat].count += 1;
      return acc;
    }, {} as Record<string, { category: string; total: number; count: number }>);

    const categoryStats = Object.values(byCategory).map(stat => ({
      ...stat,
      average: stat.total / stat.count
    }));

    return NextResponse.json({
      total,
      count: expenses.length,
      average: expenses.length > 0 ? total / expenses.length : 0,
      byCategory: categoryStats
    });
  } catch (error) {
    console.error('Error calculating stats:', error);
    return NextResponse.json(
      { error: 'Failed to calculate statistics' },
      { status: 500 }
    );
  }
}
```

### STEP 5: Create Components (1 hour)

**Component 1: Add Expense Form**

Create: `src/components/AddExpenseForm.tsx`

```typescript
'use client';

import { useState } from 'react';

interface AddExpenseFormProps {
  onExpenseAdded: () => void;
}

export default function AddExpenseForm({ onExpenseAdded }: AddExpenseFormProps) {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);

  const categories = ['Food', 'Transport', 'Entertainment', 'Utilities', 'Shopping', 'Health', 'Other'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parseFloat(amount),
          category,
          description,
          date
        })
      });

      if (!response.ok) throw new Error('Failed to add expense');

      // Reset form
      setAmount('');
      setDescription('');
      setDate(new Date().toISOString().split('T')[0]);
      
      // Notify parent
      onExpenseAdded();
    } catch (error) {
      console.error('Error:', error);
      alert('Failed to add expense');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-md">
      <h2 className="text-2xl font-bold mb-4">Add Expense</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Amount ($)</label>
          <input
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="0.00"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Optional"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-4 w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-gray-400"
      >
        {loading ? 'Adding...' : 'Add Expense'}
      </button>
    </form>
  );
}
```

**Component 2: Expense List**

Create: `src/components/ExpenseList.tsx`

```typescript
'use client';

import { Expense } from '@/lib/supabase';

interface ExpenseListProps {
  expenses: Expense[];
  onDelete: (id: number) => void;
}

export default function ExpenseList({ expenses, onDelete }: ExpenseListProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <h2 className="text-2xl font-bold p-6 bg-gray-50 border-b">Recent Expenses</h2>
      
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {expenses.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                  No expenses yet. Add your first expense above!
                </td>
              </tr>
            ) : (
              expenses.map((expense) => (
                <tr key={expense.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {formatDate(expense.date)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                      {expense.category}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {expense.description || '—'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold">
                    ${Number(expense.amount).toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                    <button
                      onClick={() => onDelete(expense.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

**Component 3: Statistics Cards**

Create: `src/components/StatsCards.tsx`

```typescript
'use client';

interface StatsCardsProps {
  total: number;
  count: number;
  average: number;
}

export default function StatsCards({ total, count, average }: StatsCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
      <div className="bg-white p-6 rounded-lg shadow-md">
        <p className="text-sm text-gray-600 mb-1">Total Spent</p>
        <p className="text-3xl font-bold text-blue-600">${total.toFixed(2)}</p>
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow-md">
        <p className="text-sm text-gray-600 mb-1">Total Expenses</p>
        <p className="text-3xl font-bold text-green-600">{count}</p>
      </div>
      
      <div className="bg-white p-6 rounded-lg shadow-md">
        <p className="text-sm text-gray-600 mb-1">Average per Expense</p>
        <p className="text-3xl font-bold text-purple-600">${average.toFixed(2)}</p>
      </div>
    </div>
  );
}
```

**Component 4: Charts**

Create: `src/components/ExpenseCharts.tsx`

```typescript
'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Expense } from '@/lib/supabase';

interface ExpenseChartsProps {
  expenses: Expense[];
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D', '#FFC658'];

export default function ExpenseCharts({ expenses }: ExpenseChartsProps) {
  // Group by category for pie chart
  const categoryData = expenses.reduce((acc, exp) => {
    const existing = acc.find(item => item.name === exp.category);
    if (existing) {
      existing.value += Number(exp.amount);
    } else {
      acc.push({ name: exp.category, value: Number(exp.amount) });
    }
    return acc;
  }, [] as { name: string; value: number }[]);

  // Group by date for line chart
  const dateData = expenses.reduce((acc, exp) => {
    const date = exp.date;
    const existing = acc.find(item => item.date === date);
    if (existing) {
      existing.amount += Number(exp.amount);
    } else {
      acc.push({ date, amount: Number(exp.amount) });
    }
    return acc;
  }, [] as { date: string; amount: number }[])
  .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
      {/* Pie Chart - Spending by Category */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h3 className="text-xl font-bold mb-4">Spending by Category</h3>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={categoryData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {categoryData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip formatter={(value: number) => `$${value.toFixed(2)}`} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Line Chart - Spending Over Time */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h3 className="text-xl font-bold mb-4">Spending Over Time</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={dateData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="date" 
              tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            />
            <YAxis />
            <Tooltip 
              labelFormatter={(date) => new Date(date).toLocaleDateString()}
              formatter={(value: number) => [`$${value.toFixed(2)}`, 'Amount']}
            />
            <Line type="monotone" dataKey="amount" stroke="#8884d8" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
```

**Component 5: CSV Import/Export**

Create: `src/components/CSVControls.tsx`

```typescript
'use client';

import { useRef } from 'react';
import Papa from 'papaparse';
import { Expense } from '@/lib/supabase';

interface CSVControlsProps {
  expenses: Expense[];
  onImportComplete: () => void;
}

export default function CSVControls({ expenses, onImportComplete }: CSVControlsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const csv = Papa.unparse(
      expenses.map(exp => ({
        date: exp.date,
        category: exp.category,
        amount: exp.amount,
        description: exp.description || ''
      }))
    );

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expenses-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      complete: async (results) => {
        try {
          for (const row of results.data as any[]) {
            if (row.date && row.category && row.amount) {
              await fetch('/api/expenses', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  date: row.date,
                  category: row.category,
                  amount: parseFloat(row.amount),
                  description: row.description || null
                })
              });
            }
          }
          alert('Import successful!');
          onImportComplete();
        } catch (error) {
          console.error('Import error:', error);
          alert('Import failed');
        }
      }
    });

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex gap-4 mb-6">
      <button
        onClick={handleExport}
        className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
      >
        Export to CSV
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        onChange={handleImport}
        className="hidden"
        id="csv-import"
      />
      <label
        htmlFor="csv-import"
        className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 cursor-pointer"
      >
        Import from CSV
      </label>
    </div>
  );
}
```

### STEP 6: Create Main Page (20 minutes)

Replace: `src/app/page.tsx`

```typescript
'use client';

import { useState, useEffect } from 'react';
import { Expense } from '@/lib/supabase';
import AddExpenseForm from '@/components/AddExpenseForm';
import ExpenseList from '@/components/ExpenseList';
import StatsCards from '@/components/StatsCards';
import ExpenseCharts from '@/components/ExpenseCharts';
import CSVControls from '@/components/CSVControls';

export default function Home() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [stats, setStats] = useState({ total: 0, count: 0, average: 0 });
  const [loading, setLoading] = useState(true);

  const fetchExpenses = async () => {
    try {
      const response = await fetch('/api/expenses');
      const data = await response.json();
      setExpenses(data.expenses || []);
    } catch (error) {
      console.error('Error fetching expenses:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/stats');
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
    fetchStats();
  }, []);

  const handleExpenseAdded = () => {
    fetchExpenses();
    fetchStats();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this expense?')) return;

    try {
      await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
      fetchExpenses();
      fetchStats();
    } catch (error) {
      console.error('Error deleting expense:', error);
      alert('Failed to delete expense');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-xl">Loading...</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <h1 className="text-4xl font-bold mb-8 text-center">💰 Expense Tracker</h1>
        
        <StatsCards {...stats} />
        
        <ExpenseCharts expenses={expenses} />
        
        <CSVControls expenses={expenses} onImportComplete={handleExpenseAdded} />
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-1">
            <AddExpenseForm onExpenseAdded={handleExpenseAdded} />
          </div>
          
          <div className="lg:col-span-2">
            <ExpenseList expenses={expenses} onDelete={handleDelete} />
          </div>
        </div>
      </div>
    </main>
  );
}
```

### STEP 7: Update Global Styles (5 minutes)

Replace: `src/app/globals.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}
```

### STEP 8: Run Your App! (2 minutes)

```bash
npm run dev
```

Go to: **http://localhost:3000**

You should see:
- ✅ Statistics cards showing total, count, average
- ✅ Pie chart (spending by category)
- ✅ Line chart (spending over time)
- ✅ Form to add expenses
- ✅ Table showing all expenses
- ✅ Export/Import CSV buttons

---

## What You've Learned

### ✅ **Frontend Skills:**
- React components with TypeScript
- TailwindCSS styling
- Form handling (controlled inputs)
- State management (useState, useEffect)
- Data visualization (Recharts)
- File upload/download
- Responsive design

### ✅ **Backend Skills:**
- Next.js API Routes (GET, POST, DELETE)
- TypeScript on backend
- Error handling
- Request/Response handling
- Route parameters ([id])

### ✅ **Database Skills:**
- Supabase setup
- SQL table creation
- CRUD operations
- Data querying
- Aggregations (sum, count, group by)

### ✅ **Full-Stack Integration:**
- Frontend ↔ Backend communication
- API calls with fetch
- Loading states
- Error handling
- Data flow

---

## Bonus Challenges (If You Want More Practice)

1. **Add Filtering:**
   - Filter expenses by category
   - Filter by date range
   - Search by description

2. **Add Editing:**
   - Click expense to edit
   - Update API route for PUT
   - Modal for edit form

3. **Add Authentication:**
   - Supabase Auth
   - Protected routes
   - User-specific expenses

4. **Add Budget Tracking:**
   - Set monthly budget per category
   - Show progress bars
   - Warnings when over budget

5. **Add Dark Mode:**
   - Toggle switch
   - Save preference to localStorage
   - Update Tailwind classes

---

## Common Issues & Solutions

**Issue: "Failed to fetch expenses"**
- Check `.env.local` has correct Supabase credentials
- Restart dev server after adding env vars

**Issue: Charts not showing**
- Make sure you have expenses in database
- Check console for errors
- Verify Recharts is installed

**Issue: CSV import not working**
- Check CSV format matches (date, category, amount, description)
- Check browser console for errors
- Make sure PapaParse is installed

**Issue: TypeScript errors**
- Run `npm install` again
- Check all type definitions are installed
- Restart VS Code

---

## Next Steps

After completing this project:

1. ✅ **You're ready for AI-BOSS!** You now know:
   - Next.js frontend + backend
   - Supabase database
   - TypeScript
   - Charts and data visualization
   - CSV import/export
   - Full CRUD operations

2. **Compare to AI-BOSS:**
   - This expense tracker = simplified AI-BOSS dashboard
   - You built: data entry, charts, CSV, database
   - AI-BOSS adds: AI agents, MCP servers, scenario simulation

3. **Start AI-BOSS with confidence:**
   - You know the stack
   - You've done frontend + backend
   - You've integrated database
   - You just need to add AI agents (LangGraph)

---

## Time Breakdown

| Task | Time |
|------|------|
| Setup project | 15 min |
| Setup Supabase | 20 min |
| Create Supabase client | 10 min |
| Create API routes | 30 min |
| Create components | 60 min |
| Create main page | 20 min |
| Styling & polish | 20 min |
| **Total** | **~3 hours** |

But you'll learn **WAY more** than 3 hours of knowledge!

---

**Ready to build? Start with STEP 1! 🚀**

Questions? Check the Next.js docs or ask me!
