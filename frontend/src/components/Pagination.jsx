export default function Pagination({
  page = 1,
  totalPages = 5,
  onChange
}) {
  return (
    <div className="pagination">

      <span>
        Halaman {page} dari {totalPages}
      </span>

      <div className="pagination-buttons">

        <button
          disabled={page <= 1}
          onClick={() => onChange?.(page - 1)}
        >
          ‹
        </button>

        {Array.from(
          { length: totalPages },
          (_, index) => index + 1
        ).map((number) => (
          <button
            key={number}
            className={
              page === number ? "active" : ""
            }
            onClick={() => onChange?.(number)}
          >
            {number}
          </button>
        ))}

        <button
          disabled={page >= totalPages}
          onClick={() => onChange?.(page + 1)}
        >
          ›
        </button>

      </div>

    </div>
  );
}