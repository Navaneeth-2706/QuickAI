import { Shrink, Image } from "lucide-react";
import React, { useState } from "react";
import axios from "axios";
import { useAuth } from "@clerk/clerk-react";
import toast from "react-hot-toast";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const ImageCompressor = () => {
  const [image, setImage] = useState(null);
  const [quality, setQuality] = useState(70);
  const [loading, setLoading] = useState(false);
  const [compressedUrl, setCompressedUrl] = useState("");
  const [sizes, setSizes] = useState(null);

  const { getToken } = useAuth();

  const onSubmitHandler = async (e) => {
    e.preventDefault();

    if (!image) {
      toast.error("Please upload an image");
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append("image", image);
      formData.append("quality", quality);

      const { data } = await axios.post(
        "/api/ai/image-compressor",
        formData,
        {
          headers: {
            Authorization: `Bearer ${await getToken()}`,
          },
        }
      );

      if (data.success) {
        setCompressedUrl(data.content);
        setSizes({
        original: data.originalSize,
        compressed: data.compressedSize,
        });
      }
      else{
        toast.error(data.message || "Image Compression Failed")
      }

    } catch (error) {
      toast.error(error.response?.data?.message || error.message );
    } finally {
      setLoading(false);
    }
  };
  const handleDownload = async () => {
    try {
      const response = await fetch(compressedUrl);
      // A Blob is raw binary file data. image file -> blob object
      const blob = await response.blob();

      // creating an anchor element(creates <a></a>). but this is not visible on the page.
      const link = document.createElement("a");   
      //creating a temp URL
      link.href = URL.createObjectURL(blob);
      
      // set download filename, this tells browse save file name as "compressed-image.jpg".
      link.download = "compressed-image.jpg";
      // add link to page
      document.body.appendChild(link);
      link.click();
      // remove link.
      document.body.removeChild(link);
      // free memory. without this unused blobs stay in memory.
      URL.revokeObjectURL(link.href);
    } catch (error) {
      toast.error("Failed to download image");
    }
  };
  const formatSize = (bytes) => {
    if (!bytes) return "";
    return (bytes / 1024).toFixed(2) + " KB";
  };

  return (
    <div className="h-full overflow-y-scroll p-6 flex items-start flex-wrap gap-6 text-slate-700">

      {/* LEFT COLUMN */}
      <form
        onSubmit={onSubmitHandler}
        className="w-full max-w-lg p-4 bg-white rounded-lg border border-gray-200"
      >
        <div className="flex items-center gap-4">
          <Shrink className="w-6 text-[#F43F5E]" />
          <h1 className="text-xl font-semibold">Image Compression</h1>
        </div>

        <p className="mt-5 text-sm font-medium">Upload Image</p>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setImage(e.target.files[0])}
          className="w-full p-2 mt-2 text-sm rounded-md border border-gray-300"
          required
        />

        <p className="mt-4 text-sm font-medium">
          Compression Quality ({quality}%)
        </p>
        <input
          type="range"
          min="30"
          max="90"
          value={quality}
          onChange={(e) => setQuality(e.target.value)}
          className="w-full mt-2"
        />

        <button
          disabled={loading}
          className="w-full flex justify-center items-center gap-3 bg-gradient-to-r from-[#F43F5E] to-[#E11D48]
          text-white px-4 py-2 mt-6 text-sm rounded-lg transition cursor-pointer"
        >
          {loading ? (
            <span className="w-4 h-4 my-1 rounded-full border-2 border-t-transparent animate-spin"></span>
          ) : (
            <Shrink className="w-5" />
          )}
          Compress Image
        </button>
      </form>

      {/* RIGHT COLUMN */}
      <div className="w-full max-w-lg p-4 bg-white rounded-lg flex flex-col border border-gray-200 min-h-94">
        <div className="flex items-center gap-3">
          <Image className="w-5 h-5 text-[#F43F5E]" />
          <h1 className="text-xl font-semibold">Compressed Image</h1>
        </div>
        
          {!compressedUrl ? (
            <div className="flex-1 flex h-full justify-center items-center">
              <div className="text-sm flex flex-col items-center gap-3 text-gray-400">
                <Image className="w-9 h-9" />
                <p className="w-full p-2">Upload an image and click "Compress Image" to get started</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col h-full">
               <img
                src={compressedUrl}
                alt="Compressed"
                className="w-full flex-1 rounded-md object-contain"
              />

              {sizes && (
                <div className="mt-3 text-sm text-gray-600 flex justify-between">
                  <span className="text-[#FB7185]">Original: {formatSize(sizes.original)}</span>
                  <span className="text-[#E11D48]">Compressed: {formatSize(sizes.compressed)}</span>
                </div>
              )}
              <button
                onClick={handleDownload}
                className="mt-4 w-full flex justify-center items-center gap-2
                bg-gradient-to-r from-[#F43F5E] to-[#E11D48] 
                text-white px-4 py-2 text-sm rounded-lg transition cursor-pointer"
              >
                Download Image
              </button>
            </div>
          )}
        

      </div>
    </div>
  );
};

export default ImageCompressor;
