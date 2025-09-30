
import { useEffect, useMemo, useState } from "react";
import {
  Button,
  Form,
  Input,
  Modal,
  Pagination,
  Select,
  Table,
  message,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import axios from "axios";

type CategoryStatus = "active" | "inactive";

type Category = {
  id: string | number;
  name: string;
  description?: string;
  status: CategoryStatus;
};

export default function Categories() {
  const [rows, setRows] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);

  // search + pagination + filter
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<CategoryStatus | "all">(
    "all"
  );
  const [page, setPage] = useState(1);
  const pageSize = 5;

  // modal / form
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form] = Form.useForm();

  // fetch categories
  const fetchCategories = async () => {
    try {
      const res = await axios.get("http://localhost:8080/categories");
      setRows(res.data || []);
    } catch (err) {
      console.error(
        "fetchCategories error:",
        (err as any).response?.data || (err as any).message
      );
      message.error("Lấy danh mục thất bại.");
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // add / update
  const onSubmit = async (values: any) => {
    try {
      setLoading(true);
      if (editing) {
        const updated = { ...editing, ...values };
        const res = await axios.put(
          `http://localhost:8080/categories/${editing.id}`,
          updated
        );
        setRows((prev) =>
          prev.map((r) => (String(r.id) === String(editing.id) ? res.data : r))
        );
        message.success("Cập nhật danh mục thành công");
      } else {
        const res = await axios.post("http://localhost:8080/categories", values);
        setRows((prev) => [...prev, res.data]);
        message.success("Thêm danh mục thành công");
      }
      form.resetFields();
      setEditing(null);
      setOpen(false);
    } catch (err) {
      console.error(
        "save error:",
        (err as any).response?.data || (err as any).message
      );
      message.error("Lưu danh mục thất bại");
    } finally {
      setLoading(false);
    }
  };

  // delete
  const onDelete = async (id: string | number) => {
    try {
      await axios.delete(`http://localhost:8080/categories/${id}`);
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
  const columns: ColumnsType<Category> = [
    { title: "Tên", dataIndex: "name", key: "name" },
    { title: "Mô tả", dataIndex: "description", key: "description" },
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
        const r = rec as Category;
        return (
          <div style={{ display: "flex", gap: 8 }}>
            <Button
              size="small"
              onClick={() => {
                setEditing(r);
                form.setFieldsValue(r);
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
        <h3>Quản lý danh mục</h3>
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
        title={editing ? "Sửa danh mục" : "Thêm danh mục"}
        open={open}
        onCancel={() => {
          setOpen(false);
          form.resetFields();
          setEditing(null);
        }}
        footer={null}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={(vals) => onSubmit(vals)}
          initialValues={{ status: "active" }}
        >
          <Form.Item name="name" label="Tên" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="description" label="Mô tả">
            <Input />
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
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button
              onClick={() => {
                setOpen(false);
                form.resetFields();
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
