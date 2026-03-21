import { NextResponse } from "next/server";
import { supabase } from "@/src/lib/supabase";

export async function GET() {
    try {
        const { data: expenses, error } = await supabase
            .from("expenses")
            .select("*");

        if (error) throw error;

        const total = expenses.reduce((sum, exp) => sum + Number(exp.amount), 0);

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
        console.error("Error fetching stats:", error);
        return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 });
    }
}