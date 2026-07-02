interface Props { cols: number; rows?: number }

export default function SkeletonRows({ cols, rows = 5 }: Props) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i}>
          {Array.from({ length: cols }).map((_, j) => (
            <td key={j}>
              <span
                className="skeleton"
                style={{ width: `${60 + Math.random() * 30}%`, height: 14 }}
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}
