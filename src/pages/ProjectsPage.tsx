import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { sb, useProjects } from "../content";
import PageIntro from "../components/PageIntro";
import RichText from "../components/RichText";
import { isEmptyRich, richToPlain } from "../lib/richText";
import Carousel from "../components/Carousel";
import Lightbox from "../components/Lightbox";
import { projectLayout } from "./projectLayouts";
import LayoutSwitch from "./projectLayouts/LayoutSwitch";
import styles from "./ProjectsPage.module.css";

/**
 * "proyectos": one endless carousel per project; clicking a photo opens it full screen.
 * Phones: no intro; title under each carousel. Sizes come from the chosen layout
 * (./projectLayouts: "opción 1", "opción 2"…), switched with ?opcion= and the button at the top.
 * Every photo is downloaded as soon as the page opens, so none appears half-loaded later (carousels, full screen).
 */
export default function ProjectsPage() {
  const projects = useProjects();
  const list = projects.projects ?? [];
  const [open, setOpen] = useState<{ project: number; photo: number } | null>(null);
  const [params] = useSearchParams();
  const layout = projectLayout(params.get("opcion"));

  useEffect(() => {
    // Preload and decode every photo; the Image objects are kept until the page closes
    const images = list.flatMap((project) => project.photos ?? []).map((photo) => {
      const img = new Image();
      img.src = photo.image;
      img.decode().catch(() => {});
      return img;
    });
    return () => images.forEach((img) => (img.src = ""));
  }, [list]);

  return (
    <article className={`${styles.page} ${layout.className}`} {...sb(projects)}>
      <h1 className="visually-hidden">proyectos</h1>
      <div className={styles.intro}>
        <PageIntro text={projects.intro} />
      </div>

      <LayoutSwitch current={layout} />

      <div className={styles.projects}>
        {list.map((project, p) => (
          <section key={p} className={styles.project} aria-label={richToPlain(project.title)} {...sb(project)}>
            <Carousel
              photos={project.photos ?? []}
              offset={(p * 0.37) % 1}
              onOpen={(photo) => setOpen({ project: p, photo })}
            />
            {!isEmptyRich(project.title) && (
              <h2 className={`t-caption ${styles.caption}`}>
                <RichText inline value={project.title} />
              </h2>
            )}
          </section>
        ))}
      </div>

      {open && (
        <Lightbox
          photos={list[open.project]?.photos ?? []}
          index={open.photo}
          onChange={(photo) => setOpen({ ...open, photo })}
          onClose={() => setOpen(null)}
        />
      )}
    </article>
  );
}
