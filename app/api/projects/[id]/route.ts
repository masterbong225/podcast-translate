import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { join } from 'path'
import { existsSync, unlinkSync } from 'fs'

/**
 * DELETE /api/projects/[id]
 * Vymaže projekt a všetky súvisiace súbory
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Neautorizovaný' }, { status: 401 })
    }

    const project = await prisma.project.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        userId: true,
        inputFile: true,
        outputFile: true,
        outputVideo: true,
      },
    })

    if (!project) {
      return NextResponse.json({ error: 'Projekt nebol nájdený' }, { status: 404 })
    }

    // Kontrola, či projekt patrí používateľovi
    if (project.userId !== session.user.id) {
      return NextResponse.json({ error: 'Prístup zamietnutý' }, { status: 403 })
    }

    // Vymazať súvisiace súbory
    const filesToDelete: string[] = []

    // Input súbor
    if (project.inputFile && !project.inputFile.startsWith('http')) {
      const inputPath = join(process.cwd(), project.inputFile)
      if (existsSync(inputPath)) {
        filesToDelete.push(inputPath)
      }
    }

    // Output audio súbor
    if (project.outputFile) {
      const outputPath = join(process.cwd(), project.outputFile)
      if (existsSync(outputPath)) {
        filesToDelete.push(outputPath)
      }
    }

    // Output video súbor
    if (project.outputVideo) {
      const videoPath = join(process.cwd(), project.outputVideo)
      if (existsSync(videoPath)) {
        filesToDelete.push(videoPath)
      }
    }

    // Vymazať JSON súbor s výsledkami (ak existuje)
    const resultsFile = join(process.cwd(), 'outputs', `${params.id}_results.json`)
    if (existsSync(resultsFile)) {
      filesToDelete.push(resultsFile)
    }

    // Vymazať súbory
    for (const filePath of filesToDelete) {
      try {
        unlinkSync(filePath)
        console.log(`[delete] Deleted file: ${filePath}`)
      } catch (error) {
        console.error(`[delete] Failed to delete file ${filePath}:`, error)
        // Pokračovať aj keď zlyhá zmazanie súboru
      }
    }

    // Vymazať projekt z databázy
    await prisma.project.delete({
      where: { id: params.id },
    })

    return NextResponse.json({ 
      success: true,
      message: 'Projekt bol úspešne vymazaný',
      deletedFiles: filesToDelete.length,
    })
  } catch (error) {
    console.error('Error deleting project:', error)
    return NextResponse.json(
      { error: 'Chyba pri mazaní projektu' },
      { status: 500 }
    )
  }
}

