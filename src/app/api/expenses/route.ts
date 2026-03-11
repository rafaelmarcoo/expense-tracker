import { NextResponse } from "next/server";
import { supabase } from "@/src/lib/supabase";

export async function GET() {
    try {
        const { data, error } = await supabase
            .from("expenses")
            .select("*")
            .order("date", { ascending: false });

        if (error) {
            console.error("Error fetching expenses:", error);
            return NextResponse.json({ error: "Failed to fetch expenses" }, { status: 500 });
        }

        return NextResponse.json(data);
    } catch (error) {
        console.error("Unexpected error:", error);
        return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { amount, description, date, category } = body;

        if (!amount || !date || !category) {
            return NextResponse.json(
                { error: "Missing required fields" }, { status: 400 }
            );
        }

        const { data, error } = await supabase
            .from("expenses")
            .insert([{ amount, description, date, category }])
            .select();

        if (error) throw error;

        return NextResponse.json({ expense: data[0]});
    } catch (error) {
        console.error("Error adding expense:", error);
        return NextResponse.json(
            { error: "Failed to add expense" }, 
            { status: 500 }
        );
    }
}
