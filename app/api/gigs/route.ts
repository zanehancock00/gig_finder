import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    // Parse query parameters
    const jobType = searchParams.get("jobType");
    const projectType = searchParams.get("projectType");
    const compensation = searchParams.get("compensation");
    const unionStatus = searchParams.get("unionStatus");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");

    // Build where clause
    const where: Prisma.GigWhereInput = {
      isActive: true,
    };

    if (jobType && jobType !== "all") {
      where.jobType = jobType;
    }

    if (projectType && projectType !== "all") {
      where.projectType = projectType;
    }

    if (compensation && compensation !== "all") {
      where.compensation = compensation;
    }

    if (unionStatus && unionStatus !== "all") {
      where.unionStatus = unionStatus;
    }

    if (search && search.trim()) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
        { location: { contains: search } },
      ];
    }

    // Get total count for pagination
    const total = await prisma.gig.count({ where });

    // Get gigs sorted by posted date (newest first), then scraped date
    const gigs = await prisma.gig.findMany({
      where,
      orderBy: [
        { postedDate: "desc" },
        { scrapedAt: "desc" },
      ],
      skip: (page - 1) * limit,
      take: limit,
    });

    return NextResponse.json({
      gigs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching gigs:", error);
    return NextResponse.json(
      { error: "Failed to fetch gigs" },
      { status: 500 }
    );
  }
}
