
import React, { useState } from "react";
import Markdown from "react-markdown";

const CreationItems = ({ item }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      onClick={() => setExpanded(!expanded)}
      className="w-full text-sm bg-white border border-gray-200 rounded-xl cursor-pointer"
    >
      {/* TOP ROW */}
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <h2 className="font-medium text-slate-800">{item.prompt}</h2>
          <p className="text-xs text-gray-500">
            {item.type} · {new Date(item.created_at).toLocaleDateString()}
          </p>
        </div>

        <span className="px-4 py-1 text-xs rounded-full border
          border-blue-300 text-blue-600 bg-blue-50">
          {item.type}
        </span>
      </div>

      {/* EXPANDED CONTENT */}
      {expanded && (
        <div className="px-6 pb-4">
          {item.type === "image" ? (
            <img
              src={item.content}
              alt="content"
              className="mt-3 w-full max-w-md rounded-lg"
            />
          ) : (
            <div className="mt-3 max-h-64 overflow-y-auto text-slate-700">
              <div className="reset-tw">
                <Markdown>{item.content}</Markdown>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CreationItems;
