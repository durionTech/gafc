import {
  BookOpen,
  Users,
  HandHeart,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";

const ministries = [
  {
    title: "Children's Ministry",
    description: "Helping children grow in Jesus and God's Word.",
    Icon: BookOpen,
  },
  {
    title: "Sisters' Prayer",
    description: "Women gathering together in prayer and fellowship.",
    Icon: HandHeart,
  },
  {
    title: "Youth Fellowship",
    description: "Building a strong generation through Christ.",
    Icon: Users,
  },
];

export default function HeartCalling() {
  return (
    <section className="bg-[#f6f4ef] px-4 py-20 sm:px-6 lg:px-8">
  
      {/* Main Container */}
      <div className="mx-auto max-w-7xl">
        {/* Section Heading */}
        <div className="mx-auto max-w-3xl text-center">
          {/* Small Label */}
          <div className="mb-5 flex items-center justify-center gap-4">
            <span className="h-px w-8 bg-[#c69b32]" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#85620f]">
              Our Heart & Calling
            </span>
            <span className="h-px w-8 bg-[#c69b32]" />
          </div> 
          {/* Heading */}
          <h2 className="font-serif text-3xl leading-tight text-[#111827] sm:text-4xl md:text-[38px]">
            Rooted in Scripture. Renewed in Spirit. Reaching{" "}
            <br className="hidden sm:block" />
            our City.
          </h2> 
          {/* Description */}
          <p className="mx-auto mt-6 max-w-2xl text-sm leading-6 text-[#665e57] sm:text-base">
            A Christ-centered church committed to worship, fellowship, prayer
            and sharing the love of Jesus Christ with our community.
          </p> 
        </div> 
        {/* Cards: the church's own ministry descriptions */}
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {ministries.map(({ title, description, Icon }) => (
            <div
              key={title}
              className="group rounded-lg bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#fff8e4]">
                <Icon className="h-5 w-5 text-[#a77b13]" />
              </div>
              <h3 className="mt-5 font-serif text-xl text-[#17130f]">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-[#6d6259]">{description}</p>
              <Link
                href="/ministries"
                className="mt-8 flex items-center gap-2 text-xs font-semibold text-[#9d1826] transition hover:text-[#74121d]"
              >
                Explore Ministries
                <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}