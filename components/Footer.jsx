import BrandIcon from "@/components/BrandIcon";
import { elsewhere } from "@/data/memorial";

/**
 * The last thing on the page: where else their friends keep them.
 *
 * An earlier version of this footer carried Privacy Policy / Terms of Service /
 * Support links that went nowhere, and the line "Honouring legacies with
 * dignity" — all inherited from a commercial template, none of it belonging
 * under a page two friends made for two friends. It was removed, and what
 * stands here now is only what is true.
 */
export default function Footer() {
  return (
    <footer className="mt-24 border-t border-hairline bg-paper-dim md:mt-section-desktop">
      <div className="shell py-14 md:py-16">
        <h2 className="label-caps text-center text-muted-deep">Elsewhere</h2>

        <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-10 gap-y-5">
          {elsewhere.map((place) => (
            <li key={place.url}>
              <a
                href={place.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-2.5"
              >
                <BrandIcon
                  name={place.icon}
                  className="h-4 w-4 shrink-0 text-muted-light transition-colors duration-200 group-hover:text-ink"
                />
                <span className="font-body text-body-md text-muted transition-colors duration-200 group-hover:text-ink">
                  {place.label}
                </span>
              </a>
            </li>
          ))}
        </ul>

        <p className="mt-10 text-center font-body text-body-md text-muted-light">
          Kept by their friends.
        </p>
      </div>
    </footer>
  );
}
