import { Suspense } from 'react'
import ProjectContent from './ProjectContent'

type Props = {
  params: Promise<{ slug: string }>
}

async function ProjectPageContent({ params }: Props) {
  const { slug } = await params

  return <ProjectContent slug={slug} />
}

export default function ProjectPage({ params }: Props) {
  return (
    <main>
      <Suspense fallback={<p>Loading project details...</p>}>
        <ProjectPageContent params={params} />
      </Suspense>
    </main>
  )
}