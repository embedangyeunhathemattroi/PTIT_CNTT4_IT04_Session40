
import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Form,
  Image,
  Input,
  Modal,
  Pagination,
  Select,
  Table,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import axios from "axios";
import { v4 as uuidv4 } from "uuid";

type ProductStatus = "active" | "inactive";

type Category = { id: number | string; name: string };
type Product = {
  id: string | number;
  name: string;
  price: number;
  categoryId: number | string;
  image: string;
  status: ProductStatus;
};

const CLOUD_NAME = import.meta.env.VITE_CLOUD_NAME;
const UPLOAD_PRESET =
  import.meta.env.VITE_UPLOAD_PRESET ||
  import.meta.env.VITE_PROJECT_NAME ||
  "upload_image";

export default function Products() {
  const [rows, setRows] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);

  // search + pagination + filter
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProductStatus | "all">("all");
  const [page, setPage] = useState(1);
  const pageSize = 5;

  // modal / form
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form] = Form.useForm();

  // upload
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string>("");

  // fetch products + categories
  const fetchProducts = async () => {
    try {
      const res = await axios.get("http://localhost:8080/products");
      setRows(res.data || []);
    } catch (err) {
      console.error(
        "fetchProducts error:",
        (err as any).response?.data || (err as any).message
      );
      message.error("Lấy sản phẩm thất bại. Kiểm tra server.");
    }
  };
  const fetchCategories = async () => {
    try {
      const res = await axios.get("http://localhost:8080/categories");
      setCategories(res.data || []);
    } catch (err) {
      console.error(
        "fetchCategories error:",
        (err as any).response?.data || (err as any).message
      );
      message.error("Lấy danh mục thất bại.");
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  // Upload file lên Cloudinary
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // immediate preview local
    setPreviewUrl(URL.createObjectURL(file));

    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", UPLOAD_PRESET);

    setUploading(true);
    try {
      const res = await axios.post(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      const secure = res.data?.secure_url || res.data?.url;
      if (secure) {
        setPreviewUrl(secure);
        form.setFieldsValue({ image: secure });
        message.success("Upload ảnh thành công");
      } else {
        message.error("Upload thất bại: Cloudinary trả kết quả không hợp lệ.");
      }
    } catch (err: any) {
      console.error("Upload error:", err.response?.data || err.message);
      message.error("Upload ảnh thất bại");
    } finally {
      setUploading(false);
    }
  };

  // add / update
  const onSubmit = async (values: any) => {
    try {
      setLoading(true);
      const payload: Product = {
        id: editing ? editing.id : uuidv4(),
        name: values.name,
        price: Number(values.price),
        categoryId: values.categoryId,
        image: values.image || previewUrl || "",
        status: values.status,
      };

      if (editing) {
        const res = await axios.put(
          `http://localhost:8080/products/${editing.id}`,
          payload
        );
        setRows((prev) =>
          prev.map((r) =>
            String(r.id) === String(editing.id) ? res.data : r
          )
        );
        message.success("Cập nhật thành công");
      } else {
        const res = await axios.post("http://localhost:8080/products", payload);
        setRows((prev) => [...prev, res.data]);
        message.success("Thêm sản phẩm thành công");
      }
      form.resetFields();
      setPreviewUrl("");
      setEditing(null);
      setOpen(false);
    } catch (err) {
      console.error(
        "save error:",
        (err as any).response?.data || (err as any).message
      );
      message.error("Lưu sản phẩm thất bại");
    } finally {
      setLoading(false);
    }
  };

  // delete
  const onDelete = async (id: string | number) => {
    try {
      await axios.delete(`http://localhost:8080/products/${id}`);
      setRows((prev) => prev.filter((r) => String(r.id) !== String(id)));
      message.success("Xóa thành công");
    } catch (err) {
      console.error(
        "delete error:",
        (err as any).response?.data || (err as any).message
      );
      message.error("Xóa thất bại");
    }
  };

  // search + filter + paginate
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const matchSearch = q ? r.name.toLowerCase().includes(q) : true;
      const matchStatus =
        statusFilter === "all" ? true : r.status === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [rows, search, statusFilter]);

  const paged = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page]);

  // columns
  const columns: ColumnsType<Product> = [
    {
      title: "Mã",
      dataIndex: "code",
      key: "code",
      width: 120,
      render: (_v, rec) =>
        (rec as any).code ?? String(rec.id).slice(0, 6),
    },
    { title: "Tên", dataIndex: "name", key: "name" },
    {
      title: "Danh mục",
      dataIndex: "categoryId",
      key: "categoryId",
      render: (catId) =>
        categories.find((c) => String(c.id) === String(catId))?.name ?? "-",
    },
    {
      title: "Giá",
      dataIndex: "price",
      key: "price",
      render: (p) => Number(p).toLocaleString() + " đ",
    },
    {
      title: "Ảnh",
      dataIndex: "image",
      key: "image",
      render: (src) => (src ? <Image src={src} width={56} /> : "-"),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (s) => (s === "active" ? "Hoạt động" : "Ngừng"),
    },
    {
      title: "Hành động",
      key: "actions",
      render: (_, rec) => {
        const r = rec as Product;
        return (
          <div style={{ display: "flex", gap: 8 }}>
            <Button
              size="small"
              onClick={() => {
                setEditing(r);
                setPreviewUrl(r.image || "");
                form.setFieldsValue({
                  name: r.name,
                  price: r.price,
                  categoryId: r.categoryId,
                  image: r.image,
                  status: r.status,
                });
                setOpen(true);
              }}
            >
              Sửa
            </Button>
            <Button size="small" danger onClick={() => onDelete(r.id)}>
              Xóa
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div style={{ padding: 16 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <h3>Quản lý sản phẩm</h3>
        <div style={{ display: "flex", gap: 8 }}>
          <Input.Search
            placeholder="Tìm kiếm"
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            style={{ width: 220 }}
            allowClear
          />
          <Select
            value={statusFilter}
            onChange={(val) => {
              setStatusFilter(val as any);
              setPage(1);
            }}
            style={{ width: 160 }}
          >
            <Select.Option value="all">Tất cả trạng thái</Select.Option>
            <Select.Option value="active">Hoạt động</Select.Option>
            <Select.Option value="inactive">Ngừng</Select.Option>
          </Select>
          <Button
            type="primary"
            onClick={() => {
              setEditing(null);
              form.resetFields();
              setPreviewUrl("");
              setOpen(true);
            }}
          >
            Thêm mới
          </Button>
        </div>
      </div>

      <Table
        columns={columns}
        dataSource={paged}
        rowKey={(r) => String(r.id)}
        pagination={false}
      />

      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12 }}>
        <Pagination
          current={page}
          pageSize={pageSize}
          total={filtered.length}
          onChange={(p) => setPage(p)}
        />
      </div>

      <Modal
        title={editing ? "Sửa sản phẩm" : "Thêm sản phẩm"}
        open={open}
        onCancel={() => {
          setOpen(false);
          form.resetFields();
          setPreviewUrl("");
          setEditing(null);
        }}
        footer={null}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(vals) => onSubmit(vals)}
        >
          <Form.Item name="name" label="Tên" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="price" label="Giá" rules={[{ required: true }]}>
            <Input type="number" />
          </Form.Item>
          <Form.Item
            name="categoryId"
            label="Danh mục"
            rules={[{ required: true }]}
          >
            <Select>
              {categories.map((c) => (
                <Select.Option key={c.id} value={c.id}>
                  {c.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="status"
            label="Trạng thái"
            rules={[{ required: true }]}
          >
            <Select>
              <Select.Option value="active">Hoạt động</Select.Option>
              <Select.Option value="inactive">Ngừng</Select.Option>
            </Select>
          </Form.Item>

          <div style={{ marginBottom: 12 }}>
            <label style={{ display: "block", marginBottom: 6 }}>
              Ảnh (chọn từ máy):
            </label>
            <input type="file" accept="image/*" onChange={handleFileChange} />
            {uploading && <div>Đang upload...</div>}
            {previewUrl && (
              <div style={{ marginTop: 8 }}>
                <Image src={previewUrl} width={120} />
              </div>
            )}
          </div>

          <Form.Item name="image" noStyle>
            <Input type="hidden" />
          </Form.Item>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button
              onClick={() => {
                setOpen(false);
                form.resetFields();
                setPreviewUrl("");
                setEditing(null);
              }}
            >
              Hủy
            </Button>
            <Button
              type="primary"
              onClick={() =>
                form
                  .validateFields()
                  .then((vals) => onSubmit(vals))
                  .catch(() => {})
              }
              loading={loading}
            >
              Lưu
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
}
